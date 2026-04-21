'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { paymentSchema, PaymentInput, chequeSchema, ChequeInput } from '@/lib/validations';
import { z } from 'zod';
import Big from 'big.js';
import { updateCustomerBalance } from './customer';

// ==================== PAYMENT ACTIONS ====================

export async function createPayment(companyId: string, data: PaymentInput) {
  try {
    const validated = paymentSchema.parse(data);
    
    // Get next sequence number
    const currentYear = new Date().getFullYear();
    const sequence = await prisma.sequence.upsert({
      where: {
        companyId_type_year: {
          companyId,
          type: 'PAYMENT',
          year: currentYear,
        },
      },
      update: { value: { increment: 1 } },
      create: {
        companyId,
        type: 'PAYMENT',
        year: currentYear,
        prefix: 'PAY',
        value: 1,
      },
    });
    
    const number = `PAY-${currentYear}-${sequence.value.toString().padStart(4, '0')}`;
    
    const payment = await prisma.$transaction(async (tx) => {
      // Create payment
      const pay = await tx.payment.create({
        data: {
          companyId,
          invoiceId: validated.invoiceId,
          customerId: validated.customerId,
          number,
          amount: new Big(validated.amount).toFixed(3),
          method: validated.method,
          date: validated.date || new Date(),
          chequeId: validated.chequeId,
          bankName: validated.bankName,
          chequeNumber: validated.chequeNumber,
          dueDate: validated.dueDate,
          notes: validated.notes,
          status: 'COMPLETED',
        },
        include: {
          invoice: true,
          customer: true,
        },
      });
      
      // If linked to invoice, update invoice payment status
      if (validated.invoiceId && pay.invoice) {
        const invoice = pay.invoice;
        const currentPaid = new Big(invoice.paidAmount);
        const newPaid = currentPaid.plus(pay.amount);
        const remaining = new Big(invoice.totalTTC).minus(newPaid);
        
        let newStatus = 'PARTIAL';
        if (remaining.lte(0)) {
          newStatus = 'PAID';
        }
        
        await tx.invoice.update({
          where: { id: validated.invoiceId },
          data: {
            paidAmount: newPaid.toFixed(3),
            remainingAmount: remaining.gt(0) ? remaining.toFixed(3) : '0.000',
            status: newStatus,
          },
        });
      }
      
      // Update customer balance (subtract payment)
      await tx.customer.update({
        where: { id: validated.customerId },
        data: {
          currentBalance: new Big(pay.customer.currentBalance).minus(pay.amount).toFixed(3),
        },
      });
      
      return pay;
    });
    
    revalidatePath('/dashboard/payments');
    revalidatePath('/dashboard/invoices');
    return { success: true, data: payment };
  } catch (error) {
    console.error('Create payment error:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create payment' }] };
  }
}

export async function getPayments(companyId: string, filters?: {
  invoiceId?: string;
  customerId?: string;
  method?: string;
  startDate?: Date;
  endDate?: Date;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.invoiceId) {
      where.invoiceId = filters.invoiceId;
    }
    
    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    
    if (filters?.method) {
      where.method = filters.method;
    }
    
    if (filters?.startDate || filters?.endDate) {
      where.date = {};
      if (filters.startDate) where.date.gte = filters.startDate;
      if (filters.endDate) where.date.lte = filters.endDate;
    }
    
    const payments = await prisma.payment.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        invoice: true,
        customer: true,
        cheque: true,
      },
    });
    
    return { success: true, data: payments };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch payments' }] };
  }
}

export async function getPaymentById(companyId: string, id: string) {
  try {
    const payment = await prisma.payment.findFirst({
      where: { id, companyId },
      include: {
        invoice: true,
        customer: true,
        cheque: true,
      },
    });
    
    if (!payment) {
      return { success: false, error: [{ message: 'Payment not found' }] };
    }
    
    return { success: true, data: payment };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch payment' }] };
  }
}

export async function rejectPayment(id: string, companyId: string, reason?: string) {
  try {
    const payment = await prisma.payment.findFirst({
      where: { id, companyId },
      include: {
        invoice: true,
        customer: true,
      },
    });
    
    if (!payment) {
      return { success: false, error: [{ message: 'Payment not found' }] };
    }
    
    await prisma.$transaction(async (tx) => {
      // Mark payment as rejected
      await tx.payment.update({
        where: { id },
        data: {
          status: 'REJECTED',
          notes: reason ? `${payment.notes || ''}\nRejected: ${reason}` : payment.notes,
        },
      });
      
      // If linked to invoice, revert payment effects
      if (payment.invoiceId && payment.invoice) {
        const invoice = payment.invoice;
        const currentPaid = new Big(invoice.paidAmount);
        const newPaid = currentPaid.minus(payment.amount);
        const remaining = new Big(invoice.totalTTC).minus(newPaid);
        
        await tx.invoice.update({
          where: { id: payment.invoiceId },
          data: {
            paidAmount: newPaid.toFixed(3),
            remainingAmount: remaining.toFixed(3),
            status: 'SENT',
          },
        });
      }
      
      // Restore customer balance
      if (payment.customer) {
        await tx.customer.update({
          where: { id: payment.customerId },
          data: {
            currentBalance: new Big(payment.customer.currentBalance).plus(payment.amount).toFixed(3),
          },
        });
      }
    });
    
    revalidatePath('/dashboard/payments');
    revalidatePath('/dashboard/invoices');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to reject payment' }] };
  }
}

// ==================== CHEQUE ACTIONS ====================

export async function createCheque(companyId: string, data: ChequeInput) {
  try {
    const validated = chequeSchema.parse(data);
    
    const cheque = await prisma.cheque.create({
      data: {
        companyId,
        ...validated,
        amount: new Big(validated.amount).toFixed(3),
        status: 'PENDING',
      },
      include: {
        customer: true,
        supplier: true,
      },
    });
    
    revalidatePath('/dashboard/cheques');
    return { success: true, data: cheque };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create cheque' }] };
  }
}

export async function updateChequeStatus(id: string, companyId: string, status: any, reason?: string) {
  try {
    const cheque = await prisma.cheque.findFirst({
      where: { id, companyId },
    });
    
    if (!cheque) {
      return { success: false, error: [{ message: 'Cheque not found' }] };
    }
    
    const updateData: any = { status };
    
    if (status === 'CLEARED') {
      updateData.clearedAt = new Date();
    } else if (status === 'REJECTED') {
      updateData.rejectedAt = new Date();
      updateData.rejectionReason = reason;
    }
    
    const updated = await prisma.cheque.update({
      where: { id },
      data: updateData,
    });
    
    revalidatePath('/dashboard/cheques');
    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to update cheque status' }] };
  }
}

export async function getCheques(companyId: string, filters?: {
  type?: string;
  status?: string;
  customerId?: string;
  overdue?: boolean;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.type) {
      where.type = filters.type;
    }
    
    if (filters?.status) {
      where.status = filters.status;
    }
    
    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    
    if (filters?.overdue) {
      where.dueDate = { lt: new Date() };
      where.status = 'PENDING';
    }
    
    const cheques = await prisma.cheque.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        customer: true,
        supplier: true,
        payments: true,
      },
    });
    
    return { success: true, data: cheques };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch cheques' }] };
  }
}

// ==================== EFFECTS DE COMMERCE ACTIONS ====================

export async function createEffect(companyId: string, data: any) {
  try {
    const effect = await prisma.effect.create({
      data: {
        companyId,
        customerId: data.customerId,
        number: data.number,
        amount: new Big(data.amount).toFixed(3),
        dueDate: data.dueDate,
        status: 'OPEN',
        installments: data.installments?.length
          ? {
              create: data.installments.map((inst: any) => ({
                number: inst.number,
                amount: new Big(inst.amount).toFixed(3),
                dueDate: inst.dueDate,
                status: 'OPEN',
              })),
            }
          : undefined,
      },
      include: {
        customer: true,
        installments: true,
      },
    });
    
    revalidatePath('/dashboard/effects');
    return { success: true, data: effect };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to create effect' }] };
  }
}

export async function getEffects(companyId: string, filters?: {
  status?: string;
  customerId?: string;
  overdue?: boolean;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.status) {
      where.status = filters.status;
    }
    
    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    
    if (filters?.overdue) {
      where.dueDate = { lt: new Date() };
      where.status = 'OPEN';
    }
    
    const effects = await prisma.effect.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        customer: true,
        installments: {
          orderBy: { number: 'asc' },
        },
      },
    });
    
    return { success: true, data: effects };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch effects' }] };
  }
}

export async function payEffectInstallment(installmentId: string, companyId: string) {
  try {
    const installment = await prisma.effectInstallment.findUnique({
      where: { id: installmentId },
      include: {
        effect: {
          include: { customer: true },
        },
      },
    });
    
    if (!installment) {
      return { success: false, error: [{ message: 'Installment not found' }] };
    }
    
    await prisma.$transaction(async (tx) => {
      // Mark installment as paid
      await tx.effectInstallment.update({
        where: { id: installmentId },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
      });
      
      // Update effect status
      const allPaid = await tx.effectInstallment.count({
        where: {
          effectId: installment.effectId,
          status: { not: 'PAID' },
        },
      });
      
      await tx.effect.update({
        where: { id: installment.effectId },
        data: {
          status: allPaid === 0 ? 'PAID' : 'PARTIAL',
        },
      });
      
      // Update customer balance
      await tx.customer.update({
        where: { id: installment.effect.customerId },
        data: {
          currentBalance: new Big(installment.effect.customer.currentBalance)
            .minus(installment.amount)
            .toFixed(3),
        },
      });
    });
    
    revalidatePath('/dashboard/effects');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to pay installment' }] };
  }
}

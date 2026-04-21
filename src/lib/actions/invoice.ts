'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { invoiceSchema, InvoiceInput } from '@/lib/validations';
import { z } from 'zod';
import Big from 'big.js';
import { calculateInvoiceTotals, calculateHT, calculateTVA } from '@/lib/finance';
import { getNextSequenceNumber } from './company';
import { adjustStock } from './product';
import { updateCustomerBalance } from './customer';
import { generateTEJXML } from '@/lib/tej-export';

// ==================== INVOICE ACTIONS ====================

export async function createInvoice(companyId: string, data: InvoiceInput) {
  try {
    const validated = invoiceSchema.parse(data);
    
    // Get next sequence number
    const number = await getNextSequenceNumber(companyId, 'INVOICE');
    
    // Get customer's retenue source percent
    const customer = await prisma.customer.findUnique({
      where: { id: validated.customerId },
    });
    
    if (!customer) {
      return { success: false, error: [{ message: 'Customer not found' }] };
    }
    
    const retenuePercent = customer.retenueSourcePercent || new Big(0);
    
    // Calculate totals
    const itemsWithTotals = validated.items.map((item, index) => {
      const totalHT = calculateHT(item.quantity, item.unitPrice, item.discount);
      const tvaAmount = calculateTVA(totalHT, item.tvaPercent);
      const totalTTC = new Big(totalHT).plus(tvaAmount).toFixed(3);
      
      return {
        ...item,
        position: index,
        totalHT,
        tvaAmount,
        totalTTC,
      };
    });
    
    const totals = calculateInvoiceTotals(
      itemsWithTotals.map(i => ({ totalHT: i.totalHT, tvaPercent: i.tvaPercent })),
      retenuePercent
    );
    
    // Create invoice in transaction with stock updates
    const invoice = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          companyId,
          customerId: validated.customerId,
          number,
          type: validated.type,
          quoteId: validated.quoteId,
          deliveryNoteId: validated.deliveryNoteId,
          notes: validated.notes,
          conditions: validated.conditions,
          totalHT: totals.totalHT,
          tvaAmount: totals.tvaAmount,
          fodecAmount: totals.fodecAmount,
          retenueAmount: totals.retenueAmount,
          timbre: totals.timbre,
          totalTTC: totals.totalTTC,
          paidAmount: new Big(0).toFixed(3),
          remainingAmount: totals.totalTTC,
          status: 'SENT',
          items: {
            create: itemsWithTotals.map(item => ({
              productId: item.productId,
              description: item.description,
              quantity: new Big(item.quantity).toFixed(3),
              unitPrice: new Big(item.unitPrice).toFixed(3),
              discount: new Big(item.discount).toFixed(3),
              tvaPercent: new Big(item.tvaPercent).toFixed(3),
              totalHT: item.totalHT,
              tvaAmount: item.tvaAmount,
              totalTTC: item.totalTTC,
              position: item.position,
            })),
          },
        },
        include: {
          customer: true,
          items: true,
        },
      });
      
      // Update stock for each item
      for (const item of inv.items) {
        if (item.productId && item.product?.trackStock) {
          await tx.stockMovement.create({
            data: {
              companyId,
              productId: item.productId,
              type: 'OUT',
              quantity: item.quantity,
              beforeQty: item.product.stockQuantity,
              afterQty: new Big(item.product.stockQuantity).minus(item.quantity).toFixed(3),
              reason: `Invoice ${inv.number}`,
              reference: inv.number,
            },
          });
          
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: new Big(item.product.stockQuantity).minus(item.quantity).toFixed(3),
            },
          });
        }
      }
      
      // Update customer balance
      await tx.customer.update({
        where: { id: validated.customerId },
        data: {
          currentBalance: new Big(customer.currentBalance).plus(totals.totalTTC).toFixed(3),
        },
      });
      
      // Update quote status if linked
      if (validated.quoteId) {
        await tx.quote.update({
          where: { id: validated.quoteId },
          data: {
            status: 'CONVERTED',
            convertedToInvoiceId: inv.id,
          },
        });
      }
      
      // Update BL status if linked
      if (validated.deliveryNoteId) {
        await tx.deliveryNote.update({
          where: { id: validated.deliveryNoteId },
          data: {
            status: 'INVOICED',
            convertedToInvoiceId: inv.id,
          },
        });
      }
      
      return inv;
    });
    
    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard/stock');
    return { success: true, data: invoice };
  } catch (error) {
    console.error('Create invoice error:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create invoice' }] };
  }
}

export async function updateInvoiceStatus(id: string, companyId: string, status: any) {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
    });
    
    if (!invoice) {
      return { success: false, error: [{ message: 'Invoice not found' }] };
    }
    
    const updated = await prisma.invoice.update({
      where: { id },
      data: { status },
    });
    
    revalidatePath('/dashboard/invoices');
    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to update invoice status' }] };
  }
}

export async function getInvoices(companyId: string, filters?: {
  status?: string;
  type?: string;
  customerId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.status) {
      where.status = filters.status;
    }
    
    if (filters?.type) {
      where.type = filters.type;
    }
    
    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    
    if (filters?.startDate || filters?.endDate) {
      where.date = {};
      if (filters.startDate) where.date.gte = filters.startDate;
      if (filters.endDate) where.date.lte = filters.endDate;
    }
    
    if (filters?.search) {
      where.number = { contains: filters.search, mode: 'insensitive' };
    }
    
    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        customer: true,
        items: {
          include: {
            product: true,
          },
        },
        payments: {
          orderBy: { date: 'desc' },
        },
      },
    });
    
    return { success: true, data: invoices };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch invoices' }] };
  }
}

export async function getInvoiceById(companyId: string, id: string) {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        customer: true,
        company: true,
        items: {
          include: {
            product: true,
          },
        },
        payments: {
          include: {
            cheque: true,
          },
          orderBy: { date: 'desc' },
        },
        quote: true,
        deliveryNote: true,
      },
    });
    
    if (!invoice) {
      return { success: false, error: [{ message: 'Invoice not found' }] };
    }
    
    return { success: true, data: invoice };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch invoice' }] };
  }
}

export async function cancelInvoice(id: string, companyId: string) {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        items: true,
        customer: true,
      },
    });
    
    if (!invoice) {
      return { success: false, error: [{ message: 'Invoice not found' }] };
    }
    
    if (invoice.status === 'PAID') {
      return { success: false, error: [{ message: 'Cannot cancel a paid invoice. Create a credit note instead.' }] };
    }
    
    await prisma.$transaction(async (tx) => {
      // Restore stock
      for (const item of invoice.items) {
        if (item.productId) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (product?.trackStock) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                stockQuantity: new Big(product.stockQuantity).plus(item.quantity).toFixed(3),
              },
            });
            
            await tx.stockMovement.create({
              data: {
                companyId,
                productId: item.productId,
                type: 'RETURN',
                quantity: item.quantity,
                beforeQty: product.stockQuantity,
                afterQty: new Big(product.stockQuantity).plus(item.quantity).toFixed(3),
                reason: `Cancelled invoice ${invoice.number}`,
                reference: invoice.number,
              },
            });
          }
        }
      }
      
      // Update customer balance
      await tx.customer.update({
        where: { id: invoice.customerId },
        data: {
          currentBalance: new Big(invoice.customer.currentBalance).minus(invoice.totalTTC).toFixed(3),
        },
      });
      
      // Cancel invoice
      await tx.invoice.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });
    });
    
    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard/stock');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to cancel invoice' }] };
  }
}

export async function exportInvoiceToTEJ(id: string, companyId: string) {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        customer: true,
        company: true,
        items: true,
      },
    });
    
    if (!invoice) {
      return { success: false, error: [{ message: 'Invoice not found' }] };
    }
    
    const xmlContent = generateTEJXML({
      invoice: {
        ...invoice,
        items: invoice.items.map(item => ({
          description: item.description,
          quantity: item.quantity.toString(),
          unitPrice: item.unitPrice.toString(),
          totalHT: item.totalHT,
          tvaPercent: item.tvaPercent.toString(),
          tvaAmount: item.tvaAmount,
        })),
      },
    });
    
    // Mark as exported
    await prisma.invoice.update({
      where: { id },
      data: {
        tejExported: true,
        tejExportedAt: new Date(),
      },
    });
    
    revalidatePath('/dashboard/invoices');
    return { success: true, data: { xml: xmlContent, filename: `${invoice.number}.xml` } };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to export TEJ XML' }] };
  }
}

export async function getInvoiceStats(companyId: string, year: number) {
  try {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);
    
    const [totalInvoices, totalRevenue, pendingInvoices, overdueInvoices] = await Promise.all([
      prisma.invoice.count({
        where: {
          companyId,
          date: { gte: startDate, lte: endDate },
          status: { not: 'CANCELLED' },
        },
      }),
      prisma.invoice.aggregate({
        where: {
          companyId,
          date: { gte: startDate, lte: endDate },
          status: { not: 'CANCELLED' },
        },
        _sum: { totalTTC: true },
      }),
      prisma.invoice.count({
        where: {
          companyId,
          status: { in: ['SENT', 'PARTIAL'] },
          date: { lt: new Date() },
        },
      }),
      prisma.invoice.count({
        where: {
          companyId,
          status: 'OVERDUE',
        },
      }),
    ]);
    
    return {
      success: true,
      data: {
        totalInvoices,
        totalRevenue: totalRevenue._sum.totalTTC || '0',
        pendingInvoices,
        overdueInvoices,
      },
    };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch stats' }] };
  }
}

'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { customerSchema, CustomerInput } from '@/lib/validations';
import { z } from 'zod';
import Big from 'big.js';

export async function createCustomer(companyId: string, data: CustomerInput) {
  try {
    const validated = customerSchema.parse(data);
    
    const customer = await prisma.customer.create({
      data: {
        ...validated,
        companyId,
        currentBalance: new Big(0).toFixed(3),
      },
      include: {
        company: true,
      },
    });
    
    revalidatePath('/dashboard/customers');
    return { success: true, data: customer };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create customer' }] };
  }
}

export async function updateCustomer(id: string, data: Partial<CustomerInput>) {
  try {
    const validated = customerSchema.partial().parse(data);
    
    const customer = await prisma.customer.update({
      where: { id },
      data: validated,
    });
    
    revalidatePath('/dashboard/customers');
    return { success: true, data: customer };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to update customer' }] };
  }
}

export async function deleteCustomer(id: string) {
  try {
    // Check if customer has invoices
    const invoicesCount = await prisma.invoice.count({
      where: { customerId: id },
    });
    
    if (invoicesCount > 0) {
      return { success: false, error: [{ message: 'Cannot delete customer with existing invoices' }] };
    }
    
    await prisma.customer.delete({
      where: { id },
    });
    
    revalidatePath('/dashboard/customers');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to delete customer' }] };
  }
}

export async function getCustomers(companyId: string) {
  try {
    const customers = await prisma.customer.findMany({
      where: { companyId },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            invoices: true,
            quotes: true,
          },
        },
      },
    });
    
    return { success: true, data: customers };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch customers' }] };
  }
}

export async function getCustomerById(companyId: string, id: string) {
  try {
    const customer = await prisma.customer.findFirst({
      where: { id, companyId },
      include: {
        invoices: {
          orderBy: { date: 'desc' },
          take: 10,
        },
        quotes: {
          orderBy: { date: 'desc' },
          take: 10,
        },
        payments: {
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
    });
    
    if (!customer) {
      return { success: false, error: [{ message: 'Customer not found' }] };
    }
    
    return { success: true, data: customer };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch customer' }] };
  }
}

export async function searchCustomers(companyId: string, query: string) {
  try {
    const customers = await prisma.customer.findMany({
      where: {
        companyId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } },
          { matriculeFiscal: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 20,
      orderBy: { name: 'asc' },
    });
    
    return { success: true, data: customers };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to search customers' }] };
  }
}

export async function updateCustomerBalance(customerId: string, amount: string, operation: 'ADD' | 'SUBTRACT') {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    
    if (!customer) {
      return { success: false, error: [{ message: 'Customer not found' }] };
    }
    
    const currentBalance = new Big(customer.currentBalance);
    const adjustment = new Big(amount);
    
    let newBalance: string;
    if (operation === 'ADD') {
      newBalance = currentBalance.plus(adjustment).toFixed(3);
    } else {
      newBalance = currentBalance.minus(adjustment).toFixed(3);
    }
    
    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: { currentBalance: newBalance },
    });
    
    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to update balance' }] };
  }
}

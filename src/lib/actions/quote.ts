'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { quoteSchema, QuoteInput, invoiceSchema, InvoiceInput, deliveryNoteSchema, DeliveryNoteInput } from '@/lib/validations';
import { z } from 'zod';
import Big from 'big.js';
import { calculateInvoiceTotals, calculateHT, calculateTVA } from '@/lib/finance';
import { getNextSequenceNumber } from './company';
import { adjustStock } from './product';
import { updateCustomerBalance } from './customer';

// ==================== QUOTE ACTIONS ====================

export async function createQuote(companyId: string, data: QuoteInput) {
  try {
    const validated = quoteSchema.parse(data);
    
    // Get next sequence number
    const number = await getNextSequenceNumber(companyId, 'QUOTE');
    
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
      0 // No retenue on quotes by default
    );
    
    const quote = await prisma.quote.create({
      data: {
        companyId,
        customerId: validated.customerId,
        number,
        validityDate: validated.validityDate,
        status: validated.status,
        notes: validated.notes,
        conditions: validated.conditions,
        totalHT: totals.totalHT,
        tvaAmount: totals.tvaAmount,
        fodecAmount: totals.fodecAmount,
        retenueAmount: totals.retenueAmount,
        timbre: totals.timbre,
        totalTTC: totals.totalTTC,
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
    
    revalidatePath('/dashboard/quotes');
    return { success: true, data: quote };
  } catch (error) {
    console.error('Create quote error:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create quote' }] };
  }
}

export async function updateQuote(id: string, companyId: string, data: Partial<QuoteInput>) {
  try {
    const quote = await prisma.quote.findFirst({
      where: { id, companyId },
    });
    
    if (!quote) {
      return { success: false, error: [{ message: 'Quote not found' }] };
    }
    
    if (quote.status === 'CONVERTED') {
      return { success: false, error: [{ message: 'Cannot update a converted quote' }] };
    }
    
    // Recalculate totals if items changed
    if (data.items) {
      const validated = quoteSchema.partial().parse({ ...data, items: data.items });
      
      const itemsWithTotals = validated.items!.map((item, index) => {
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
        0
      );
      
      // Delete existing items and create new ones
      await prisma.$transaction([
        prisma.quoteItem.deleteMany({ where: { quoteId: id } }),
        prisma.quote.update({
          where: { id },
          data: {
            ...validated,
            totalHT: totals.totalHT,
            tvaAmount: totals.tvaAmount,
            fodecAmount: totals.fodecAmount,
            retenueAmount: totals.retenueAmount,
            timbre: totals.timbre,
            totalTTC: totals.totalTTC,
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
        }),
      ]);
    } else {
      await prisma.quote.update({
        where: { id },
        data: data,
      });
    }
    
    revalidatePath('/dashboard/quotes');
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to update quote' }] };
  }
}

export async function getQuotes(companyId: string, filters?: {
  status?: string;
  customerId?: string;
  search?: string;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.status) {
      where.status = filters.status;
    }
    
    if (filters?.customerId) {
      where.customerId = filters.customerId;
    }
    
    if (filters?.search) {
      where.number = { contains: filters.search, mode: 'insensitive' };
    }
    
    const quotes = await prisma.quote.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        customer: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });
    
    return { success: true, data: quotes };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch quotes' }] };
  }
}

export async function getQuoteById(companyId: string, id: string) {
  try {
    const quote = await prisma.quote.findFirst({
      where: { id, companyId },
      include: {
        customer: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });
    
    if (!quote) {
      return { success: false, error: [{ message: 'Quote not found' }] };
    }
    
    return { success: true, data: quote };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch quote' }] };
  }
}

export async function deleteQuote(id: string, companyId: string) {
  try {
    const quote = await prisma.quote.findFirst({
      where: { id, companyId },
    });
    
    if (!quote) {
      return { success: false, error: [{ message: 'Quote not found' }] };
    }
    
    if (quote.status === 'CONVERTED') {
      return { success: false, error: [{ message: 'Cannot delete a converted quote' }] };
    }
    
    await prisma.quote.delete({
      where: { id },
    });
    
    revalidatePath('/dashboard/quotes');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to delete quote' }] };
  }
}

// Convert Quote to Delivery Note
export async function convertQuoteToBL(quoteId: string, companyId: string) {
  try {
    const quote = await prisma.quote.findFirst({
      where: { id: quoteId, companyId },
      include: {
        customer: true,
        items: true,
      },
    });
    
    if (!quote) {
      return { success: false, error: [{ message: 'Quote not found' }] };
    }
    
    if (quote.status === 'CONVERTED') {
      return { success: false, error: [{ message: 'Quote already converted' }] };
    }
    
    // Generate BL number
    const blNumber = await getNextSequenceNumber(companyId, 'DELIVERY');
    
    // Create BL
    const bl = await prisma.deliveryNote.create({
      data: {
        companyId,
        customerId: quote.customerId,
        number: blNumber,
        quoteId: quote.id,
        status: 'DRAFT',
        items: {
          create: quote.items.map((item, index) => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            position: index,
          })),
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });
    
    // Update quote status
    await prisma.quote.update({
      where: { id: quoteId },
      data: {
        status: 'CONVERTED',
        convertedToBLId: bl.id,
      },
    });
    
    revalidatePath('/dashboard/quotes');
    revalidatePath('/dashboard/delivery-notes');
    return { success: true, data: bl };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to convert quote to BL' }] };
  }
}

// Convert Quote to Invoice
export async function convertQuoteToInvoice(quoteId: string, companyId: string) {
  try {
    const quote = await prisma.quote.findFirst({
      where: { id: quoteId, companyId },
      include: {
        customer: true,
        items: true,
      },
    });
    
    if (!quote) {
      return { success: false, error: [{ message: 'Quote not found' }] };
    }
    
    if (quote.status === 'CONVERTED') {
      return { success: false, error: [{ message: 'Quote already converted' }] };
    }
    
    // Generate invoice number
    const invoiceNumber = await getNextSequenceNumber(companyId, 'INVOICE');
    
    // Get customer's retenue source percent
    const customer = await prisma.customer.findUnique({
      where: { id: quote.customerId },
    });
    
    const retenuePercent = customer?.retenueSourcePercent || new Big(0);
    
    // Calculate totals with retenue
    const itemsForCalculation = quote.items.map(i => ({
      totalHT: i.totalHT,
      tvaPercent: i.tvaPercent,
    }));
    
    const totals = calculateInvoiceTotals(itemsForCalculation, retenuePercent);
    
    // Create invoice
    const invoice = await prisma.invoice.create({
      data: {
        companyId,
        customerId: quote.customerId,
        number: invoiceNumber,
        type: 'STANDARD',
        status: 'SENT',
        quoteId: quote.id,
        totalHT: totals.totalHT,
        tvaAmount: totals.tvaAmount,
        fodecAmount: totals.fodecAmount,
        retenueAmount: totals.retenueAmount,
        timbre: totals.timbre,
        totalTTC: totals.totalTTC,
        paidAmount: new Big(0).toFixed(3),
        remainingAmount: totals.totalTTC,
        notes: quote.notes,
        conditions: quote.conditions,
        items: {
          create: quote.items.map((item, index) => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            tvaPercent: item.tvaPercent,
            totalHT: item.totalHT,
            tvaAmount: item.tvaAmount,
            totalTTC: item.totalTTC,
            position: index,
          })),
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });
    
    // Update stock for each item
    for (const item of quote.items) {
      if (item.productId) {
        await adjustStock(
          item.productId,
          companyId,
          item.quantity.toString(),
          'OUT',
          `Invoice ${invoice.number}`,
          invoice.number
        );
      }
    }
    
    // Update customer balance
    await updateCustomerBalance(quote.customerId, totals.totalTTC, 'ADD');
    
    // Update quote status
    await prisma.quote.update({
      where: { id: quoteId },
      data: {
        status: 'CONVERTED',
        convertedToInvoiceId: invoice.id,
      },
    });
    
    revalidatePath('/dashboard/quotes');
    revalidatePath('/dashboard/invoices');
    revalidatePath('/dashboard/stock');
    return { success: true, data: invoice };
  } catch (error) {
    console.error('Convert quote to invoice error:', error);
    return { success: false, error: [{ message: 'Failed to convert quote to invoice' }] };
  }
}

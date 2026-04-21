import { z } from 'zod';

// Common validators
export const currencySchema = z.string().regex(/^\d+\.?\d{0,3}$/, 'Invalid currency format');
export const positiveNumberSchema = z.number().positive('Must be positive');
export const optionalString = z.string().optional().nullable();

// Company validation
export const companySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  postalCode: z.string().optional().nullable(),
  matriculeFiscal: z.string().regex(/^\d{7}\/[A-Z]\/\d{4}$/, 'Invalid matricule fiscal format (e.g., 1234567/A/2020)').optional().nullable(),
  registreCommerce: z.string().optional().nullable(),
  codeTVA: z.string().regex(/^[A-Z]\d{7}$/, 'Invalid code TVA format (e.g., A1234567)').optional().nullable(),
  defaultTVA: z.number().min(0).max(100).default(19),
  defaultFODEC: z.number().min(0).max(100).default(1),
  defaultRetenueSource: z.number().min(0).max(100).default(0),
});

// Customer validation
export const customerSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  type: z.enum(['INDIVIDUAL', 'COMPANY', 'ADMINISTRATION']).default('INDIVIDUAL'),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  postalCode: z.string().optional().nullable(),
  matriculeFiscal: z.string().optional().nullable(),
  registreCommerce: z.string().optional().nullable(),
  codeTVA: z.string().optional().nullable(),
  paymentDelayDays: z.number().int().min(0).default(0),
  retenueSourcePercent: z.number().min(0).max(100).default(0),
  creditLimit: z.number().min(0).optional().nullable(),
});

// Product validation
export const productSchema = z.object({
  reference: z.string().min(1, 'Reference is required'),
  barcode: z.string().optional().nullable(),
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional().nullable(),
  purchasePrice: z.number().min(0).default(0),
  salePrice: z.number().min(0).default(0),
  tvaPercent: z.number().min(0).max(100).default(19),
  stockQuantity: z.number().min(0).default(0),
  minStockAlert: z.number().min(0).default(5),
  trackStock: z.boolean().default(true),
  unit: z.enum(['PIECE', 'KG', 'LITRE', 'METRE', 'CARTON', 'PALETTE', 'HEURE', 'JOUR']).default('PIECE'),
  categoryId: z.string().optional().nullable(),
  supplierId: z.string().optional().nullable(),
});

// Quote/Invoice item validation
export const itemSchema = z.object({
  productId: z.string().optional().nullable(),
  description: z.string().min(1, 'Description is required'),
  quantity: z.number().positive('Quantity must be positive').default(1),
  unitPrice: z.number().min(0, 'Price must be positive'),
  discount: z.number().min(0).max(100).default(0),
  tvaPercent: z.number().min(0).max(100).default(19),
});

// Quote validation
export const quoteSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  validityDate: z.date().optional().nullable(),
  status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CONVERTED']).default('DRAFT'),
  items: z.array(itemSchema).min(1, 'At least one item is required'),
  notes: z.string().optional().nullable(),
  conditions: z.string().optional().nullable(),
});

// Invoice validation
export const invoiceSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  type: z.enum(['STANDARD', 'PROFORMA', 'AVOIR', 'ACOMPTE']).default('STANDARD'),
  quoteId: z.string().optional().nullable(),
  deliveryNoteId: z.string().optional().nullable(),
  items: z.array(itemSchema).min(1, 'At least one item is required'),
  notes: z.string().optional().nullable(),
  conditions: z.string().optional().nullable(),
});

// Delivery Note validation
export const deliveryNoteSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  quoteId: z.string().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().optional().nullable(),
    description: z.string().min(1),
    quantity: z.number().positive().default(1),
    unitPrice: z.number().min(0).optional().nullable(),
  })).min(1, 'At least one item is required'),
  notes: z.string().optional().nullable(),
  receivedBy: z.string().optional().nullable(),
});

// Payment validation
export const paymentSchema = z.object({
  invoiceId: z.string().optional().nullable(),
  customerId: z.string().min(1, 'Customer is required'),
  amount: z.number().positive('Amount must be positive'),
  method: z.enum(['CASH', 'CHEQUE', 'VIREMENT', 'TRAITE', 'CARTE', 'EFFET']).default('CASH'),
  date: z.date().default(new Date()),
  chequeId: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  chequeNumber: z.string().optional().nullable(),
  dueDate: z.date().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// Cheque validation
export const chequeSchema = z.object({
  type: z.enum(['EMIS', 'RECU']),
  number: z.string().min(1, 'Cheque number is required'),
  amount: z.number().positive('Amount must be positive'),
  dueDate: z.date(),
  bankName: z.string().min(1, 'Bank name is required'),
  accountNumber: z.string().optional().nullable(),
  customerId: z.string().optional().nullable(),
  supplierId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// Effect validation
export const effectSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  number: z.string().min(1, 'Effect number is required'),
  amount: z.number().positive('Amount must be positive'),
  dueDate: z.date(),
  installments: z.array(z.object({
    number: z.number().int().positive(),
    amount: z.number().positive(),
    dueDate: z.date(),
  })).optional().default([]),
  notes: z.string().optional().nullable(),
});

// Type exports
export type CompanyInput = z.infer<typeof companySchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ItemInput = z.infer<typeof itemSchema>;
export type QuoteInput = z.infer<typeof quoteSchema>;
export type InvoiceInput = z.infer<typeof invoiceSchema>;
export type DeliveryNoteInput = z.infer<typeof deliveryNoteSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type ChequeInput = z.infer<typeof chequeSchema>;
export type EffectInput = z.infer<typeof effectSchema>;

'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { companySchema, CompanyInput } from '@/lib/validations';
import { z } from 'zod';

export async function createCompany(data: CompanyInput) {
  try {
    const validated = companySchema.parse(data);
    
    // Generate unique slug
    const slug = validated.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const company = await prisma.company.create({
      data: {
        ...validated,
        slug,
      },
    });
    
    revalidatePath('/dashboard');
    return { success: true, data: company };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create company' }] };
  }
}

export async function updateCompany(id: string, data: Partial<CompanyInput>) {
  try {
    const validated = companySchema.partial().parse(data);
    
    const company = await prisma.company.update({
      where: { id },
      data: validated,
    });
    
    revalidatePath('/dashboard/settings');
    return { success: true, data: company };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to update company' }] };
  }
}

export async function getCompanyBySlug(slug: string) {
  try {
    const company = await prisma.company.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            customers: true,
            invoices: true,
            products: true,
            users: true,
          },
        },
      },
    });
    
    return { success: true, data: company };
  } catch (error) {
    return { success: false, error: [{ message: 'Company not found' }] };
  }
}

export async function getCurrentYearSequence(companyId: string, type: string) {
  const currentYear = new Date().getFullYear();
  
  let sequence = await prisma.sequence.findUnique({
    where: {
      companyId_type_year: {
        companyId,
        type,
        year: currentYear,
      },
    },
  });
  
  if (!sequence) {
    sequence = await prisma.sequence.create({
      data: {
        companyId,
        type,
        year: currentYear,
        prefix: type.substring(0, 3).toUpperCase(),
        value: 0,
      },
    });
  }
  
  return sequence;
}

export async function getNextSequenceNumber(companyId: string, type: string): Promise<string> {
  const currentYear = new Date().getFullYear();
  
  const sequence = await prisma.sequence.upsert({
    where: {
      companyId_type_year: {
        companyId,
        type,
        year: currentYear,
      },
    },
    update: {
      value: { increment: 1 },
    },
    create: {
      companyId,
      type,
      year: currentYear,
      prefix: type.substring(0, 3).toUpperCase(),
      value: 1,
    },
  });
  
  const paddedSeq = sequence.value.toString().padStart(4, '0');
  return `${sequence.prefix}-${currentYear}-${paddedSeq}`;
}

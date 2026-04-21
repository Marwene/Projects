'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { productSchema, ProductInput } from '@/lib/validations';
import { z } from 'zod';
import Big from 'big.js';
import { StockMovementType } from '@prisma/client';

export async function createProduct(companyId: string, data: ProductInput) {
  try {
    const validated = productSchema.parse(data);
    
    const product = await prisma.product.create({
      data: {
        ...validated,
        companyId,
        stockQuantity: new Big(validated.stockQuantity || 0).toFixed(3),
      },
      include: {
        category: true,
        supplier: true,
      },
    });
    
    revalidatePath('/dashboard/products');
    return { success: true, data: product };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to create product' }] };
  }
}

export async function updateProduct(id: string, data: Partial<ProductInput>) {
  try {
    const validated = productSchema.partial().parse(data);
    
    const product = await prisma.product.update({
      where: { id },
      data: validated,
    });
    
    revalidatePath('/dashboard/products');
    return { success: true, data: product };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors };
    }
    return { success: false, error: [{ message: 'Failed to update product' }] };
  }
}

export async function deleteProduct(id: string) {
  try {
    await prisma.product.delete({
      where: { id },
    });
    
    revalidatePath('/dashboard/products');
    return { success: true };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to delete product' }] };
  }
}

export async function getProducts(companyId: string, filters?: {
  categoryId?: string;
  search?: string;
  lowStock?: boolean;
}) {
  try {
    const where: any = { companyId };
    
    if (filters?.categoryId) {
      where.categoryId = filters.categoryId;
    }
    
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { reference: { contains: filters.search, mode: 'insensitive' } },
        { barcode: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    
    if (filters?.lowStock) {
      where.stockQuantity = {
        lte: prisma.product.fields.minStockAlert,
      };
    }
    
    const products = await prisma.product.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        category: true,
        supplier: true,
      },
    });
    
    return { success: true, data: products };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch products' }] };
  }
}

export async function getProductById(companyId: string, id: string) {
  try {
    const product = await prisma.product.findFirst({
      where: { id, companyId },
      include: {
        category: true,
        supplier: true,
        stockMovements: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });
    
    if (!product) {
      return { success: false, error: [{ message: 'Product not found' }] };
    }
    
    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch product' }] };
  }
}

export async function adjustStock(
  productId: string,
  companyId: string,
  quantity: string,
  type: StockMovementType,
  reason?: string,
  reference?: string
) {
  try {
    const product = await prisma.product.findFirst({
      where: { id: productId, companyId },
    });
    
    if (!product) {
      return { success: false, error: [{ message: 'Product not found' }] };
    }
    
    const currentQty = new Big(product.stockQuantity);
    const adjustment = new Big(quantity);
    let newQty: string;
    
    if (type === 'IN') {
      newQty = currentQty.plus(adjustment).toFixed(3);
    } else if (type === 'OUT') {
      if (currentQty.lt(adjustment)) {
        return { success: false, error: [{ message: 'Insufficient stock' }] };
      }
      newQty = currentQty.minus(adjustment).toFixed(3);
    } else if (type === 'ADJUSTMENT') {
      newQty = adjustment.toFixed(3);
    } else {
      newQty = currentQty.toFixed(3);
    }
    
    // Create stock movement and update product in transaction
    const [movement, updatedProduct] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          companyId,
          productId,
          type,
          quantity: adjustment.toFixed(3),
          beforeQty: currentQty.toFixed(3),
          afterQty: newQty,
          reason,
          reference,
        },
      }),
      prisma.product.update({
        where: { id: productId },
        data: { stockQuantity: newQty },
      }),
    ]);
    
    revalidatePath('/dashboard/stock');
    return { success: true, data: { movement, product: updatedProduct } };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to adjust stock' }] };
  }
}

export async function getLowStockProducts(companyId: string) {
  try {
    const products = await prisma.product.findMany({
      where: {
        companyId,
        trackStock: true,
      },
      where: {
        companyId,
        trackStock: true,
        stockQuantity: {
          lte: prisma.product.fields.minStockAlert,
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });
    
    return { success: true, data: products };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch low stock products' }] };
  }
}

export async function getCategories(companyId: string) {
  try {
    const categories = await prisma.category.findMany({
      where: { companyId },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
        parent: true,
      },
    });
    
    return { success: true, data: categories };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to fetch categories' }] };
  }
}

export async function createCategory(companyId: string, name: string, parentId?: string) {
  try {
    const category = await prisma.category.create({
      data: {
        companyId,
        name,
        parentId,
      },
    });
    
    revalidatePath('/dashboard/products');
    return { success: true, data: category };
  } catch (error) {
    return { success: false, error: [{ message: 'Failed to create category' }] };
  }
}

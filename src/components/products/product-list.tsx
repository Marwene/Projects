'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, AlertTriangle } from 'lucide-react';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '@/lib/actions/product';
import { useUIStore } from '@/stores';

interface ProductListProps {
  companyId: string;
}

export function ProductList({ companyId }: ProductListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const { openProductModal } = useUIStore();

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', companyId, filter],
    queryFn: () => getProducts(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products', companyId] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'LOW_STOCK', 'OUT_OF_STOCK'] as const).map((status) => (
            <Button
              key={status}
              variant={filter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(status)}
            >
              {status === 'ALL' ? 'Tous' : status === 'LOW_STOCK' ? 'Stock faible' : 'Rupture'}
            </Button>
          ))}
        </div>
        <Button onClick={openProductModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau Produit
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Référence</th>
              <th className="p-3 text-left font-medium">Nom</th>
              <th className="p-3 text-left font-medium">Catégorie</th>
              <th className="p-3 text-left font-medium">Prix HT</th>
              <th className="p-3 text-left font-medium">TVA</th>
              <th className="p-3 text-right font-medium">Stock</th>
              <th className="p-3 text-center font-medium">Alerte</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products?.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground">
                  Aucun produit trouvé
                </td>
              </tr>
            ) : (
              products?.map((product) => {
                const isLowStock = product.stockQuantity <= product.minStockAlert;
                const isOutOfStock = product.stockQuantity <= 0;

                return (
                  <tr key={product.id} className="border-t hover:bg-muted/50">
                    <td className="p-3 font-medium">{product.reference}</td>
                    <td className="p-3">{product.name}</td>
                    <td className="p-3">{product.category?.name || '-'}</td>
                    <td className="p-3">{formatTND(product.salePrice.toString())} TND</td>
                    <td className="p-3">{product.tvaPercent}%</td>
                    <td className={`p-3 text-right font-medium ${
                      isOutOfStock ? 'text-red-600' : isLowStock ? 'text-orange-600' : ''
                    }`}>
                      {product.stockQuantity} {product.unit}
                      {isOutOfStock && <AlertTriangle className="inline w-4 h-4 ml-1 text-red-600" />}
                    </td>
                    <td className="p-3 text-center">{product.minStockAlert}</td>
                    <td className="p-3">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="icon" title="Voir">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Modifier">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Supprimer"
                          onClick={() => deleteMutation.mutate(product.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

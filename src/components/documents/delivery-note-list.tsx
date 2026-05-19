'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, FileText, ArrowRight } from 'lucide-react';
import {
  getDeliveryNotes,
  createDeliveryNote,
  updateDeliveryNote,
  deleteDeliveryNote,
  convertBLToInvoice,
} from '@/lib/actions/invoice'; // BL actions are in invoice.ts
import { useUIStore } from '@/stores';

interface DeliveryNoteListProps {
  companyId: string;
}

export function DeliveryNoteList({ companyId }: DeliveryNoteListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'DELIVERED' | 'INVOICED'>('ALL');
  const { openBLModal } = useUIStore();

  const { data: deliveryNotes, isLoading } = useQuery({
    queryKey: ['delivery-notes', companyId, filter],
    queryFn: () => getDeliveryNotes(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDeliveryNote(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-notes', companyId] });
    },
  });

  const handleConvertToInvoice = async (blId: string) => {
    await convertBLToInvoice(companyId, blId);
    queryClient.invalidateQueries({ queryKey: ['delivery-notes', companyId] });
    queryClient.invalidateQueries({ queryKey: ['invoices', companyId] });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'DRAFT', 'DELIVERED', 'INVOICED'] as const).map((status) => (
            <Button
              key={status}
              variant={filter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(status)}
            >
              {status === 'ALL' ? 'Tous' : status}
            </Button>
          ))}
        </div>
        <Button onClick={openBLModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau BL
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Date</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-left font-medium">Livré le</th>
              <th className="p-3 text-left font-medium">Reçu par</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {deliveryNotes?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Aucun bon de livraison trouvé
                </td>
              </tr>
            ) : (
              deliveryNotes?.map((bl) => (
                <tr key={bl.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{bl.number}</td>
                  <td className="p-3">{bl.customer.name}</td>
                  <td className="p-3">
                    {new Date(bl.date).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      bl.status === 'INVOICED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      bl.status === 'DELIVERED' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {bl.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {bl.deliveredAt 
                      ? new Date(bl.deliveredAt).toLocaleDateString('fr-TN')
                      : '-'
                    }
                  </td>
                  <td className="p-3">{bl.receivedBy || '-'}</td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="PDF">
                        <FileText className="w-4 h-4" />
                      </Button>
                      {bl.status !== 'INVOICED' && bl.status !== 'CANCELLED' ? (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          title="Convertir en Facture"
                          onClick={() => handleConvertToInvoice(bl.id)}
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      ) : null}
                      <Button variant="ghost" size="icon" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer"
                        onClick={() => deleteMutation.mutate(bl.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

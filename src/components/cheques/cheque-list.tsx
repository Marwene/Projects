'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, AlertTriangle, Printer } from 'lucide-react';
import {
  getCheques,
  createCheque,
  updateCheque,
  deleteCheque,
  clearCheque,
  rejectCheque,
} from '@/lib/actions/payment';
import { useUIStore } from '@/stores';

interface ChequeListProps {
  companyId: string;
  type?: 'EMIS' | 'RECU';
}

export function ChequeList({ companyId, type }: ChequeListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'CLEARED' | 'REJECTED'>('ALL');

  const { data: cheques, isLoading } = useQuery({
    queryKey: ['cheques', companyId, type, filter],
    queryFn: () => getCheques(companyId, type, filter === 'ALL' ? undefined : filter),
  });

  const clearMutation = useMutation({
    mutationFn: (id: string) => clearCheque(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cheques', companyId] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => 
      rejectCheque(companyId, id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cheques', companyId] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  const title = type === 'EMIS' ? 'Chèques Émis' : type === 'RECU' ? 'Chèques Reçus' : 'Tous les Chèques';

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'PENDING', 'CLEARED', 'REJECTED'] as const).map((status) => (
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
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau Chèque
        </Button>
      </div>

      <h3 className="text-lg font-semibold">{title}</h3>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Banque</th>
              <th className="p-3 text-left font-medium">Échéance</th>
              <th className="p-3 text-left font-medium">Partie</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-right font-medium">Montant</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cheques?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Aucun chèque trouvé
                </td>
              </tr>
            ) : (
              cheques?.map((cheque) => (
                <tr key={cheque.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{cheque.number}</td>
                  <td className="p-3">{cheque.bankName}</td>
                  <td className="p-3">
                    {new Date(cheque.dueDate).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    {cheque.customer?.name || cheque.supplier?.name || '-'}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      cheque.status === 'CLEARED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      cheque.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      cheque.status === 'POSTPONED' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    }`}>
                      {cheque.status}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatTND(cheque.amount.toString())} TND
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Imprimer">
                        <Printer className="w-4 h-4" />
                      </Button>
                      {cheque.status === 'PENDING' && (
                        <>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Encaisser"
                            onClick={() => clearMutation.mutate(cheque.id)}
                          >
                            <AlertTriangle className="w-4 h-4 text-green-600" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Rejeter"
                            onClick={() => {
                              const reason = prompt('Motif du rejet:');
                              if (reason) rejectMutation.mutate({ id: cheque.id, reason });
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </>
                      )}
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

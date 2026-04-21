'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, Download } from 'lucide-react';
import {
  getPayments,
  createPayment,
  updatePayment,
  deletePayment,
} from '@/lib/actions/payment';
import { useUIStore } from '@/stores';

interface PaymentListProps {
  companyId: string;
}

export function PaymentList({ companyId }: PaymentListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED' | 'REJECTED'>('ALL');
  const { openPaymentModal } = useUIStore();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', companyId, filter],
    queryFn: () => getPayments(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePayment(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments', companyId] });
      queryClient.invalidateQueries({ queryKey: ['invoices', companyId] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'PENDING', 'COMPLETED', 'REJECTED'] as const).map((status) => (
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
        <Button onClick={openPaymentModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau Paiement
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Date</th>
              <th className="p-3 text-left font-medium">Facture</th>
              <th className="p-3 text-left font-medium">Méthode</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-right font-medium">Montant</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments?.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground">
                  Aucun paiement trouvé
                </td>
              </tr>
            ) : (
              payments?.map((payment) => (
                <tr key={payment.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{payment.number}</td>
                  <td className="p-3">{payment.customer.name}</td>
                  <td className="p-3">
                    {new Date(payment.date).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    {payment.invoice?.number || '-'}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded text-xs bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                      {payment.method}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      payment.status === 'COMPLETED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      payment.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    }`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatTND(payment.amount.toString())} TND
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Reçu">
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer"
                        onClick={() => deleteMutation.mutate(payment.id)}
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

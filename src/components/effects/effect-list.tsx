'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, AlertTriangle } from 'lucide-react';
import {
  getEffects,
  createEffect,
  updateEffect,
  deleteEffect,
  payEffectInstallment,
} from '@/lib/actions/payment';
import { useUIStore } from '@/stores';

interface EffectListProps {
  companyId: string;
}

export function EffectList({ companyId }: EffectListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'PAID' | 'PARTIAL' | 'OVERDUE'>('ALL');

  const { data: effects, isLoading } = useQuery({
    queryKey: ['effects', companyId, filter],
    queryFn: () => getEffects(companyId, filter === 'ALL' ? undefined : filter),
  });

  const payInstallmentMutation = useMutation({
    mutationFn: ({ effectId, installmentId }: { effectId: string; installmentId: string }) => 
      payEffectInstallment(companyId, effectId, installmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['effects', companyId] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'OPEN', 'PAID', 'PARTIAL', 'OVERDUE'] as const).map((status) => (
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
          Nouvel Effet de Commerce
        </Button>
      </div>

      <h3 className="text-lg font-semibold">Effets de Commerce</h3>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Échéance</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-right font-medium">Montant Total</th>
              <th className="p-3 text-right font-medium">Reste</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {effects?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Aucun effet de commerce trouvé
                </td>
              </tr>
            ) : (
              effects?.map((effect) => (
                <tr key={effect.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{effect.number}</td>
                  <td className="p-3">{effect.customer.name}</td>
                  <td className="p-3">
                    {new Date(effect.dueDate).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      effect.status === 'PAID' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      effect.status === 'OVERDUE' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      effect.status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                      'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                    }`}>
                      {effect.status}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatTND(effect.amount.toString())} TND
                  </td>
                  <td className="p-3 text-right text-red-600 dark:text-red-400">
                    {formatTND(
                      effect.installments
                        .filter(i => i.status !== 'PAID')
                        .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0).toString()
                    )} TND
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Installments Detail */}
      {effects && effects.length > 0 && (
        <div className="mt-6">
          <h4 className="text-md font-semibold mb-2">Échéanciers</h4>
          <div className="border rounded-lg">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="p-3 text-left font-medium">Effet</th>
                  <th className="p-3 text-left font-medium">#</th>
                  <th className="p-3 text-left font-medium">Échéance</th>
                  <th className="p-3 text-left font-medium">Statut</th>
                  <th className="p-3 text-right font-medium">Montant</th>
                  <th className="p-3 text-center font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {effects.flatMap(effect => 
                  effect.installments.map(installment => (
                    <tr key={installment.id} className="border-t hover:bg-muted/50">
                      <td className="p-3">{effect.number}</td>
                      <td className="p-3">{installment.number}</td>
                      <td className="p-3">
                        {new Date(installment.dueDate).toLocaleDateString('fr-TN')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs ${
                          installment.status === 'PAID' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}>
                          {installment.status}
                        </span>
                      </td>
                      <td className="p-3 text-right font-medium">
                        {formatTND(installment.amount.toString())} TND
                      </td>
                      <td className="p-3">
                        {installment.status === 'OPEN' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => payInstallmentMutation.mutate({ 
                              effectId: effect.id, 
                              installmentId: installment.id 
                            })}
                          >
                            Marquer payé
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

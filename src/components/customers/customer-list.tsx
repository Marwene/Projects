'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, AlertTriangle } from 'lucide-react';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '@/lib/actions/customer';
import { useUIStore } from '@/stores';

interface CustomerListProps {
  companyId: string;
}

export function CustomerList({ companyId }: CustomerListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'COMPANY' | 'INDIVIDUAL'>('ALL');
  const { openCustomerModal } = useUIStore();

  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers', companyId, filter],
    queryFn: () => getCustomers(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCustomer(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers', companyId] });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'COMPANY', 'INDIVIDUAL'] as const).map((type) => (
            <Button
              key={type}
              variant={filter === type ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(type)}
            >
              {type === 'ALL' ? 'Tous' : type === 'COMPANY' ? 'Sociétés' : 'Particuliers'}
            </Button>
          ))}
        </div>
        <Button onClick={openCustomerModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau Client
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Nom</th>
              <th className="p-3 text-left font-medium">Type</th>
              <th className="p-3 text-left font-medium">Contact</th>
              <th className="p-3 text-left font-medium">Ville</th>
              <th className="p-3 text-left font-medium">MF</th>
              <th className="p-3 text-right font-medium">Solde</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Aucun client trouvé
                </td>
              </tr>
            ) : (
              customers?.map((customer) => (
                <tr key={customer.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{customer.name}</td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {customer.type}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="text-sm">
                      {customer.phone && <div>{customer.phone}</div>}
                      {customer.email && <div className="text-muted-foreground">{customer.email}</div>}
                    </div>
                  </td>
                  <td className="p-3">{customer.city || '-'}</td>
                  <td className="p-3 text-sm font-mono">{customer.matriculeFiscal || '-'}</td>
                  <td className={`p-3 text-right font-medium ${
                    customer.currentBalance > 0 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {formatTND(customer.currentBalance.toString())} TND
                  </td>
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
                        onClick={() => deleteMutation.mutate(customer.id)}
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

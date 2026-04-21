'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, Eye, Trash2, Edit, FileText, ArrowRight } from 'lucide-react';
import {
  getQuotes,
  createQuote,
  updateQuote,
  deleteQuote,
  convertQuoteToBL,
  convertQuoteToInvoice,
} from '@/lib/actions/quote';
import { useUIStore } from '@/stores';

interface QuoteListProps {
  companyId: string;
}

export function QuoteList({ companyId }: QuoteListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED'>('ALL');
  const { openQuoteModal } = useUIStore();

  const { data: quotes, isLoading } = useQuery({
    queryKey: ['quotes', companyId, filter],
    queryFn: () => getQuotes(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteQuote(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes', companyId] });
    },
  });

  const handleConvertToBL = async (quoteId: string) => {
    await convertQuoteToBL(companyId, quoteId);
    queryClient.invalidateQueries({ queryKey: ['quotes', companyId] });
    queryClient.invalidateQueries({ queryKey: ['delivery-notes', companyId] });
  };

  const handleConvertToInvoice = async (quoteId: string) => {
    await convertQuoteToInvoice(companyId, quoteId);
    queryClient.invalidateQueries({ queryKey: ['quotes', companyId] });
    queryClient.invalidateQueries({ queryKey: ['invoices', companyId] });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED'] as const).map((status) => (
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
        <Button onClick={openQuoteModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau Devis
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Date</th>
              <th className="p-3 text-left font-medium">Validité</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-right font-medium">Total TTC</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {quotes?.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Aucun devis trouvé
                </td>
              </tr>
            ) : (
              quotes?.map((quote) => (
                <tr key={quote.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{quote.number}</td>
                  <td className="p-3">{quote.customer.name}</td>
                  <td className="p-3">
                    {new Date(quote.date).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    {quote.validityDate 
                      ? new Date(quote.validityDate).toLocaleDateString('fr-TN')
                      : '-'
                    }
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      quote.status === 'ACCEPTED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      quote.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      quote.status === 'EXPIRED' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                      quote.status === 'SENT' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {quote.status}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatTND(quote.totalTTC)} TND
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="PDF">
                        <FileText className="w-4 h-4" />
                      </Button>
                      {quote.status === 'SENT' || quote.status === 'ACCEPTED' ? (
                        <>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Convertir en BL"
                            onClick={() => handleConvertToBL(quote.id)}
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Convertir en Facture"
                            onClick={() => handleConvertToInvoice(quote.id)}
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                        </>
                      ) : null}
                      <Button variant="ghost" size="icon" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer"
                        onClick={() => deleteMutation.mutate(quote.id)}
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

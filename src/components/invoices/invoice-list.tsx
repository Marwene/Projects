'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { Plus, FileText, Download, Eye, Trash2, Edit } from 'lucide-react';
import {
  getInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  convertQuoteToInvoice,
  convertBLToInvoice,
  exportInvoiceTEJ,
} from '@/lib/actions/invoice';
import { useUIStore } from '@/stores';

interface InvoiceListProps {
  companyId: string;
}

export function InvoiceList({ companyId }: InvoiceListProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE'>('ALL');
  const { openInvoiceModal } = useUIStore();

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['invoices', companyId, filter],
    queryFn: () => getInvoices(companyId, filter === 'ALL' ? undefined : filter),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInvoice(companyId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', companyId] });
    },
  });

  const handleConvertFromQuote = async (quoteId: string) => {
    await convertQuoteToInvoice(companyId, quoteId);
    queryClient.invalidateQueries({ queryKey: ['invoices', companyId] });
    queryClient.invalidateQueries({ queryKey: ['quotes', companyId] });
  };

  const handleExportTEJ = async (invoiceId: string) => {
    const result = await exportInvoiceTEJ(companyId, invoiceId);
    if (result.success && result.xml) {
      const blob = new Blob([result.xml], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TEJ-${invoiceId}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Chargement...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {(['ALL', 'DRAFT', 'SENT', 'PAID', 'OVERDUE'] as const).map((status) => (
            <Button
              key={status}
              variant={filter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(status)}
            >
              {status === 'ALL' ? 'Toutes' : status}
            </Button>
          ))}
        </div>
        <Button onClick={openInvoiceModal}>
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle Facture
        </Button>
      </div>

      <div className="border rounded-lg">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="p-3 text-left font-medium">Numéro</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Date</th>
              <th className="p-3 text-left font-medium">Type</th>
              <th className="p-3 text-left font-medium">Statut</th>
              <th className="p-3 text-right font-medium">Total TTC</th>
              <th className="p-3 text-right font-medium">Reste</th>
              <th className="p-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices?.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground">
                  Aucune facture trouvée
                </td>
              </tr>
            ) : (
              invoices?.map((invoice) => (
                <tr key={invoice.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 font-medium">{invoice.number}</td>
                  <td className="p-3">{invoice.customer.name}</td>
                  <td className="p-3">
                    {new Date(invoice.date).toLocaleDateString('fr-TN')}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {invoice.type}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      invoice.status === 'PAID' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      invoice.status === 'OVERDUE' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      invoice.status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {invoice.status}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatTND(invoice.totalTTC)} TND
                  </td>
                  <td className="p-3 text-right text-red-600 dark:text-red-400">
                    {formatTND(invoice.remainingAmount)} TND
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1">
                      <Button variant="ghost" size="icon" title="Voir">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="PDF">
                        <FileText className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Export TEJ" onClick={() => handleExportTEJ(invoice.id)}>
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer"
                        onClick={() => deleteMutation.mutate(invoice.id)}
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

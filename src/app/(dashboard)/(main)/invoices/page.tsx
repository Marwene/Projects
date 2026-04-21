import { InvoiceList } from '@/components/invoices/invoice-list';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function InvoicesPage() {
  // In a real app, get companyId from session/auth
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Factures</h1>
          <p className="text-muted-foreground">Gérez vos factures et suivis de paiement</p>
        </div>
      </div>

      <InvoiceList companyId={companyId} />
    </div>
  );
}

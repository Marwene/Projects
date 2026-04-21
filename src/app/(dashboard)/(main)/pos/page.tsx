import { POSInterface } from '@/components/pos/pos-interface';

export default function POSPage() {
  const companyId = 'demo-company-id';
  const customerId = 'cash-customer-id'; // Default walk-in customer

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Point de Vente</h1>
        <p className="text-muted-foreground">Ventes rapides et encaissements</p>
      </div>

      <POSInterface companyId={companyId} customerId={customerId} />
    </div>
  );
}

import { PaymentList } from '@/components/payments/payment-list';

export default function PaymentsPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Paiements</h1>
        <p className="text-muted-foreground">Suivez les paiements et encaissements</p>
      </div>

      <PaymentList companyId={companyId} />
    </div>
  );
}

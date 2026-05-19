import { ChequeList } from '@/components/cheques/cheque-list';

export default function ChequesPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Chèques</h1>
        <p className="text-muted-foreground">Gérez vos chèques émis et reçus</p>
      </div>

      <div className="grid gap-6">
        <ChequeList companyId={companyId} type="RECU" />
        <ChequeList companyId={companyId} type="EMIS" />
      </div>
    </div>
  );
}

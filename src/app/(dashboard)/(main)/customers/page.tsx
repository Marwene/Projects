import { CustomerList } from '@/components/customers/customer-list';

export default function CustomersPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Clients</h1>
        <p className="text-muted-foreground">Gérez votre portefeuille clients</p>
      </div>

      <CustomerList companyId={companyId} />
    </div>
  );
}

import { QuoteList } from '@/components/quotes/quote-list';

export default function QuotesPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Devis</h1>
        <p className="text-muted-foreground">Créez et suivez vos devis clients</p>
      </div>

      <QuoteList companyId={companyId} />
    </div>
  );
}

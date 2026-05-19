import { ProductList } from '@/components/products/product-list';

export default function ProductsPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Produits</h1>
        <p className="text-muted-foreground">Gérez votre catalogue et stocks</p>
      </div>

      <ProductList companyId={companyId} />
    </div>
  );
}

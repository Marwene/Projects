import { DeliveryNoteList } from '@/components/documents/delivery-note-list';

export default function DeliveryNotesPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bons de Livraison</h1>
        <p className="text-muted-foreground">Gérez vos livraisons et suivis</p>
      </div>

      <DeliveryNoteList companyId={companyId} />
    </div>
  );
}

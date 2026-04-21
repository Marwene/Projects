import { EffectList } from '@/components/effects/effect-list';

export default function EffectsPage() {
  const companyId = 'demo-company-id';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Effets de Commerce</h1>
        <p className="text-muted-foreground">Gérez vos traites et échéanciers</p>
      </div>

      <EffectList companyId={companyId} />
    </div>
  );
}

import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  // Get stats (these would normally be filtered by company)
  const [invoicesCount, quotesCount, customersCount, productsCount] = await Promise.all([
    prisma.invoice.count(),
    prisma.quote.count(),
    prisma.customer.count(),
    prisma.product.count(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Tableau de bord</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Vue d&apos;ensemble de votre activité
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Factures"
          value={invoicesCount.toString()}
          description="Total factures émises"
          icon="📄"
        />
        <StatCard
          title="Devis"
          value={quotesCount.toString()}
          description="Total devis créés"
          icon="📝"
        />
        <StatCard
          title="Clients"
          value={customersCount.toString()}
          description="Base clients active"
          icon="👥"
        />
        <StatCard
          title="Produits"
          value={productsCount.toString()}
          description="Référence produits"
          icon="📦"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <QuickActionCard
          title="Nouveau devis"
          description="Créer un nouveau devis pour un client"
          href="/dashboard/quotes?new=true"
          icon="➕"
        />
        <QuickActionCard
          title="Nouvelle facture"
          description="Créer une facture manuellement"
          href="/dashboard/invoices?new=true"
          icon="💰"
        />
        <QuickActionCard
          title="Vente rapide"
          description="Ouvrir la caisse (POS)"
          href="/dashboard/pos"
          icon="🏪"
        />
      </div>

      {/* Empty State Message */}
      <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center">
        <h3 className="text-lg font-medium mb-2">Commencez à utiliser Tunisia SaaS</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-4">
          Configurez votre entreprise et commencez à créer vos premiers documents.
        </p>
        <a
          href="/dashboard/settings"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Configurer mon entreprise
        </a>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: string;
}) {
  return (
    <div className="rounded-lg border bg-white dark:bg-gray-900 p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{description}</p>
    </div>
  );
}

function QuickActionCard({
  title,
  description,
  href,
  icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: string;
}) {
  return (
    <a
      href={href}
      className="rounded-lg border bg-white dark:bg-gray-900 p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
    >
      <div className="flex items-start gap-4">
        <span className="text-3xl">{icon}</span>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>
        </div>
      </div>
    </a>
  );
}

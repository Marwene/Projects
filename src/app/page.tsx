import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-16">
        <nav className="flex justify-between items-center mb-12">
          <h1 className="text-2xl font-bold text-primary">Tunisia SaaS</h1>
          <Link 
            href="/dashboard"
            className="bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90 transition-colors"
          >
            Connexion
          </Link>
        </nav>

        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-5xl font-bold mb-6 text-gray-900 dark:text-white">
            Gestion Commerciale pour la Tunisie
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Factures, devis, bons de livraison, stocks et paiements. 
            Tout en un, conforme à la réglementation tunisienne.
          </p>
          <div className="flex gap-4 justify-center">
            <Link 
              href="/dashboard"
              className="bg-primary text-primary-foreground px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              Commencer gratuitement
            </Link>
            <Link 
              href="#features"
              className="border border-gray-300 dark:border-gray-600 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              En savoir plus
            </Link>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-16">
        <h3 className="text-3xl font-bold text-center mb-12 text-gray-900 dark:text-white">
          Fonctionnalités complètes
        </h3>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: "Facturation",
              description: "Créez des factures conformes avec TVA, FODEC et retenue à la source automatiques.",
              icon: "📄"
            },
            {
              title: "Devis & BL",
              description: "Convertissez vos devis en bons de livraison puis en factures en un clic.",
              icon: "🔄"
            },
            {
              title: "Stocks",
              description: "Gérez vos stocks en temps réel avec alertes automatiques.",
              icon: "📦"
            },
            {
              title: "Paiements",
              description: "Suivez les paiements, chèques et effets de commerce.",
              icon: "💳"
            },
            {
              title: "Export TEJ",
              description: "Exportez vos factures au format XML TEJ pour la déclaration fiscale.",
              icon: "📤"
            },
            {
              title: "POS",
              description: "Ventes rapides avec impression ticket 80mm.",
              icon: "🏪"
            }
          ].map((feature) => (
            <div key={feature.title} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h4 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">{feature.title}</h4>
              <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-gray-200 dark:border-gray-700">
        <p className="text-center text-gray-600 dark:text-gray-400">
          © 2024 Tunisia SaaS. Conforme à la réglementation fiscale tunisienne.
        </p>
      </footer>
    </div>
  );
}

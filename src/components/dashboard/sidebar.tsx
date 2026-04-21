"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  Package,
  Users,
  Truck,
  CreditCard,
  Banknote,
  Receipt,
  Settings,
  Store,
} from "lucide-react";

const navigation = [
  { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
  { name: "Devis", href: "/dashboard/quotes", icon: FileText },
  { name: "Factures", href: "/dashboard/invoices", icon: Receipt },
  { name: "Bons de livraison", href: "/dashboard/delivery-notes", icon: Truck },
  { name: "Ventes (POS)", href: "/dashboard/pos", icon: Store },
  { name: "Produits", href: "/dashboard/products", icon: Package },
  { name: "Stocks", href: "/dashboard/stock", icon: ShoppingCart },
  { name: "Clients", href: "/dashboard/customers", icon: Users },
  { name: "Paiements", href: "/dashboard/payments", icon: CreditCard },
  { name: "Chèques", href: "/dashboard/cheques", icon: Banknote },
  { name: "Effets", href: "/dashboard/effects", icon: Receipt },
  { name: "Paramètres", href: "/dashboard/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="fixed inset-y-0 left-0 z-50 hidden w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 lg:block">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center px-6 border-b border-gray-200 dark:border-gray-700">
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            Tunisia SaaS
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User section */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary font-semibold">A</span>
            </div>
            <div>
              <p className="text-sm font-medium">Admin</p>
              <p className="text-xs text-gray-500">admin@company.tn</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

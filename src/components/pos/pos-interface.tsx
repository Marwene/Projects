'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTND } from '@/lib/finance';
import { ShoppingCart, Plus, Minus, Trash2, Printer, CreditCard, Banknote } from 'lucide-react';
import { getProducts } from '@/lib/actions/product';
import { usePOSStore } from '@/stores';
import { createInvoice } from '@/lib/actions/invoice';

interface POSInterfaceProps {
  companyId: string;
  customerId: string; // Default cash customer
}

export function POSInterface({ companyId, customerId }: POSInterfaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, total } = usePOSStore();

  const { data: products } = useQuery({
    queryKey: ['products', companyId],
    queryFn: () => getProducts(companyId),
  });

  const filteredProducts = products?.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.barcode && p.barcode.includes(searchQuery))
  );

  const handleAddToCart = (product: typeof products[0]) => {
    if (product.stockQuantity <= 0) return;
    
    addToCart({
      productId: product.id,
      name: product.name,
      price: parseFloat(product.salePrice.toString()),
      quantity: 1,
      tvaPercent: parseFloat(product.tvaPercent.toString()),
    });
  };

  const handleCheckout = async (method: 'CASH' | 'CARD') => {
    if (cart.length === 0) return;

    const items = cart.map(item => ({
      productId: item.productId,
      description: item.name,
      quantity: item.quantity,
      unitPrice: item.price,
      discount: 0,
      tvaPercent: item.tvaPercent,
    }));

    await createInvoice(companyId, {
      customerId,
      type: 'STANDARD',
      items,
      notes: 'Vente POS',
    });

    clearCart();
    alert('Vente enregistrée avec succès!');
  };

  const handlePrint = () => {
    // Generate POS receipt (80mm)
    const receiptContent = `
      <div style="font-family: monospace; font-size: 10px;">
        <h3 style="text-align: center;">REÇU DE VENTE</h3>
        <p>Date: ${new Date().toLocaleString('fr-TN')}</p>
        <hr/>
        ${cart.map(item => 
          `<div>${item.name} x${item.quantity} - ${formatTND((item.price * item.quantity).toString())} TND</div>`
        ).join('')}
        <hr/>
        <div style="text-align: right; font-weight: bold;">
          TOTAL: ${formatTND(total.toString())} TND
        </div>
      </div>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow?.document.write(receiptContent);
    printWindow?.document.close();
    printWindow?.print();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-100px)]">
      {/* Products Grid */}
      <div className="lg:col-span-2 space-y-4 overflow-auto">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Rechercher produit (nom, réf, barcode)..."
            className="flex-1 p-2 border rounded-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {filteredProducts?.map((product) => (
            <button
              key={product.id}
              onClick={() => handleAddToCart(product)}
              disabled={product.stockQuantity <= 0}
              className={`p-4 border rounded-lg text-left hover:bg-muted transition-colors ${
                product.stockQuantity <= 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <div className="font-medium">{product.name}</div>
              <div className="text-sm text-muted-foreground">{product.reference}</div>
              <div className="mt-2 flex justify-between items-center">
                <span className="font-semibold">{formatTND(product.salePrice.toString())} TND</span>
                <span className={`text-xs px-2 py-1 rounded ${
                  product.stockQuantity <= 0 
                    ? 'bg-red-100 text-red-800' 
                    : product.stockQuantity <= product.minStockAlert
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-green-100 text-green-800'
                }`}>
                  Stock: {product.stockQuantity}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="bg-card border rounded-lg p-4 flex flex-col h-full">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <ShoppingCart className="w-5 h-5" />
          Panier
        </h3>

        <div className="flex-1 overflow-auto space-y-2">
          {cart.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              Panier vide
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="flex justify-between items-center p-2 bg-muted rounded">
                <div className="flex-1">
                  <div className="font-medium text-sm">{item.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatTND(item.price.toString())} TND/unit
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-red-600"
                    onClick={() => removeFromCart(item.productId)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 pt-4 border-t space-y-2">
          <div className="flex justify-between text-lg font-semibold">
            <span>Total</span>
            <span>{formatTND(total.toString())} TND</span>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button 
              onClick={() => handleCheckout('CASH')}
              disabled={cart.length === 0}
              className="gap-2"
            >
              <Banknote className="w-4 h-4" />
              Espèces
            </Button>
            <Button 
              onClick={() => handleCheckout('CARD')}
              disabled={cart.length === 0}
              variant="outline"
              className="gap-2"
            >
              <CreditCard className="w-4 h-4" />
              Carte
            </Button>
          </div>

          <Button 
            onClick={handlePrint}
            disabled={cart.length === 0}
            variant="outline"
            className="w-full mt-2 gap-2"
          >
            <Printer className="w-4 h-4" />
            Imprimer Reçu
          </Button>

          {cart.length > 0 && (
            <Button 
              onClick={clearCart}
              variant="ghost"
              className="w-full mt-2 text-red-600"
            >
              Vider le panier
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

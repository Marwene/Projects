import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface UIState {
  // Sidebar
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  
  // Theme
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  
  // Current company
  currentCompanyId: string | null;
  setCurrentCompanyId: (id: string | null) => void;
  
  // Mobile
  isMobile: boolean;
  setIsMobile: (mobile: boolean) => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  // Notifications
  showNotifications: boolean;
  setShowNotifications: (show: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // Sidebar
      sidebarOpen: true,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      
      // Theme
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      
      // Current company
      currentCompanyId: null,
      setCurrentCompanyId: (id) => set({ currentCompanyId: id }),
      
      // Mobile
      isMobile: false,
      setIsMobile: (mobile) => set({ isMobile: mobile }),
      
      // Search
      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),
      
      // Notifications
      showNotifications: false,
      setShowNotifications: (show) => set({ showNotifications: show }),
    }),
    {
      name: 'tunisia-saas-ui-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        sidebarOpen: state.sidebarOpen,
        currentCompanyId: state.currentCompanyId,
      }),
    }
  )
);

// Document creation modal state
interface DocumentModalState {
  isQuoteModalOpen: boolean;
  isInvoiceModalOpen: boolean;
  isBLModalOpen: boolean;
  isPaymentModalOpen: boolean;
  isProductModalOpen: boolean;
  isCustomerModalOpen: boolean;
  
  openQuoteModal: () => void;
  closeQuoteModal: () => void;
  openInvoiceModal: () => void;
  closeInvoiceModal: () => void;
  openBLModal: () => void;
  closeBLModal: () => void;
  openPaymentModal: () => void;
  closePaymentModal: () => void;
  openProductModal: () => void;
  closeProductModal: () => void;
  openCustomerModal: () => void;
  closeCustomerModal: () => void;
}

export const useDocumentModalStore = create<DocumentModalState>((set) => ({
  isQuoteModalOpen: false,
  isInvoiceModalOpen: false,
  isBLModalOpen: false,
  isPaymentModalOpen: false,
  isProductModalOpen: false,
  isCustomerModalOpen: false,
  
  openQuoteModal: () => set({ isQuoteModalOpen: true }),
  closeQuoteModal: () => set({ isQuoteModalOpen: false }),
  openInvoiceModal: () => set({ isInvoiceModalOpen: true }),
  closeInvoiceModal: () => set({ isInvoiceModalOpen: false }),
  openBLModal: () => set({ isBLModalOpen: true }),
  closeBLModal: () => set({ isBLModalOpen: false }),
  openPaymentModal: () => set({ isPaymentModalOpen: true }),
  closePaymentModal: () => set({ isPaymentModalOpen: false }),
  openProductModal: () => set({ isProductModalOpen: true }),
  closeProductModal: () => set({ isProductModalOpen: false }),
  openCustomerModal: () => set({ isCustomerModalOpen: true }),
  closeCustomerModal: () => set({ isCustomerModalOpen: false }),
}));

// POS Cart state
interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  tvaPercent: number;
}

interface POSState {
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
}

export const usePOSStore = create<POSState>((set, get) => ({
  cart: [],
  
  addToCart: (item) => {
    const currentCart = get().cart;
    const existingItem = currentCart.find(i => i.productId === item.productId);
    
    if (existingItem) {
      set({
        cart: currentCart.map(i =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        ),
      });
    } else {
      set({ cart: [...currentCart, item] });
    }
  },
  
  removeFromCart: (productId) => {
    set({ cart: get().cart.filter(i => i.productId !== productId) });
  },
  
  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    
    set({
      cart: get().cart.map(i =>
        i.productId === productId ? { ...i, quantity } : i
      ),
    });
  },
  
  clearCart: () => set({ cart: [] }),
  
  get total() {
    return get().cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
}));

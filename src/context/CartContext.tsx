import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  BeverageCartItem,
  BeverageProduct,
  BeverageVariant,
  CartItem,
  SaladCartItem,
  SaladConfiguration,
} from '../types/nabitte';

const CART_STORAGE_KEY = 'nabitte_cart_v1';

function generateItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  isCartOpen: boolean;
  isCheckoutOpen: boolean;
  toastMessage: string | null;
  editingSaladItem: SaladCartItem | null;
  openCart: () => void;
  closeCart: () => void;
  openCheckout: () => void;
  closeCheckout: () => void;
  addSalad: (configuration: SaladConfiguration, quantity?: number) => void;
  updateSalad: (id: string, configuration: SaladConfiguration) => void;
  addBeverage: (product: BeverageProduct, variant: BeverageVariant, quantity: number) => void;
  updateItemQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  startEditingSalad: (item: SaladCartItem) => void;
  clearEditingSalad: () => void;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore parse errors
    }
    return [];
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [editingSaladItem, setEditingSaladItem] = useState<SaladCartItem | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const addSalad = useCallback(
    (configuration: SaladConfiguration, quantity = 1) => {
      const clonedConfig: SaladConfiguration = JSON.parse(JSON.stringify(configuration));
      const newItem: SaladCartItem = {
        id: generateItemId(),
        type: 'salad',
        configuration: clonedConfig,
        quantity: Math.max(1, quantity),
      };
      // Each salad keeps its own independent configuration and is never auto-merged
      setItems((prev) => [...prev, newItem]);
      showToast('Salada adicionada ao carrinho.');
    },
    [showToast]
  );

  const updateSalad = useCallback(
    (id: string, configuration: SaladConfiguration) => {
      const clonedConfig: SaladConfiguration = JSON.parse(JSON.stringify(configuration));
      setItems((prev) =>
        prev.map((item) =>
          item.id === id && item.type === 'salad'
            ? { ...item, configuration: clonedConfig }
            : item
        )
      );
      setEditingSaladItem(null);
      showToast('Configuração da salada atualizada.');
    },
    [showToast]
  );

  const addBeverage = useCallback(
    (product: BeverageProduct, variant: BeverageVariant, quantity: number) => {
      const safeQty = Math.max(1, quantity);
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item): item is BeverageCartItem =>
            item.type === 'beverage' &&
            item.productId === product.id &&
            item.variantId === variant.id
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          const target = updated[existingIndex] as BeverageCartItem;
          updated[existingIndex] = { ...target, quantity: target.quantity + safeQty };
          return updated;
        }
        const newBev: BeverageCartItem = {
          id: generateItemId(),
          type: 'beverage',
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          variantName: variant.name,
          volume: product.volume,
          unitPrice: product.price,
          quantity: safeQty,
        };
        return [...prev, newBev];
      });
      showToast(`${variant.name} (${product.volume}) adicionado ao carrinho.`);
    },
    [showToast]
  );

  const updateItemQuantity = useCallback((id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: nextQty };
        })
        .filter((item): item is CartItem => item !== null)
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const startEditingSalad = useCallback((item: SaladCartItem) => {
    setEditingSaladItem(item);
    setIsCartOpen(false);
    const el = document.getElementById('monte-sua-salada');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const clearEditingSalad = useCallback(() => {
    setEditingSaladItem(null);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        isCartOpen,
        isCheckoutOpen,
        toastMessage,
        editingSaladItem,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        openCheckout: () => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        },
        closeCheckout: () => setIsCheckoutOpen(false),
        addSalad,
        updateSalad,
        addBeverage,
        updateItemQuantity,
        removeItem,
        clearCart,
        startEditingSalad,
        clearEditingSalad,
        dismissToast: () => setToastMessage(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { Product, CartItem } from '../types';
import { useToast } from './ToastContext';

interface CartContextType {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  couponCode: string | null;
  total: number;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'lekhani_cart_items';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { success, info } = useToast();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load cart from localStorage', e);
    }
    return [];
  });

  const [couponCode, setCouponCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [items]);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    if (quantity <= 0 || product.stock <= 0 || product.isActive === false) {
      return;
    }
    const safeQty = Math.floor(quantity);
    if (safeQty <= 0) return;

    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const newQty = Math.min(existing.quantity + safeQty, product.stock);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, { product, quantity: Math.min(safeQty, product.stock) }];
    });
    success(`Added to cart`, `${product.name.substring(0, 32)}... (Qty: ${safeQty})`);
  }, [success]);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => {
      const item = prev.find((i) => i.product.id === productId);
      if (item) {
        info(`Removed from cart`, item.product.name.substring(0, 30));
      }
      return prev.filter((i) => i.product.id !== productId);
    });
  }, [info]);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const safeQty = Math.floor(quantity);
    if (safeQty <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const clamped = Math.min(safeQty, item.product.stock);
            return { ...item, quantity: clamped };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode(null);
  }, []);

  const applyCoupon = useCallback((code: string): boolean => {
    const clean = code.trim().toUpperCase();
    if (clean === 'STUDENT10' || clean === 'TARINI50' || clean === 'LEKHANI50') {
      setCouponCode(clean);
      return true;
    }
    return false;
  }, []);

  const removeCoupon = useCallback(() => {
    setCouponCode(null);
  }, []);

  const cartCount = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  }, [items]);

  // Tax calculation based on item's GST rate (average or proportional)
  const tax = useMemo(() => {
    return Math.round(
      items.reduce((sum, item) => {
        const rate = item.product.gstRate || 12;
        return sum + (item.product.price * item.quantity * rate) / 100;
      }, 0)
    );
  }, [items]);

  // Free delivery across India on orders above ₹499
  const shipping = useMemo(() => {
    if (items.length === 0) return 0;
    return subtotal >= 499 ? 0 : 49;
  }, [items.length, subtotal]);

  // Discount calculation
  const discount = useMemo(() => {
    if (!couponCode) return 0;
    if (couponCode === 'STUDENT10') {
      return Math.round(subtotal * 0.1);
    }
    if (couponCode === 'TARINI50' || couponCode === 'LEKHANI50') {
      return Math.min(50, subtotal);
    }
    return 0;
  }, [couponCode, subtotal]);

  const total = useMemo(() => {
    if (items.length === 0) return 0;
    return Math.max(0, subtotal + tax + shipping - discount);
  }, [items.length, subtotal, tax, shipping, discount]);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        subtotal,
        tax,
        shipping,
        discount,
        couponCode,
        total,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

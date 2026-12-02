import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  summary: {
    itemCount: 0,
    totalQuantity: 0,
    subtotalAmount: 0,
    gstAmount: 0,
    totalAmount: 0,
  },
};

export function CartProvider({ children }) {
  const { isUser, isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated || !isUser) {
      setCart(EMPTY_CART);
      return;
    }
    setCartLoading(true);
    try {
      const res = await apiRequest('/api/cart');
      setCart(res.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, isUser]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    const res = await apiRequest('/api/cart/items', {
      method: 'POST',
      body: { productId, quantity },
    });
    setCart(res.data);
    return res.data;
  };

  const updateQuantity = async (productId, quantity) => {
    const res = await apiRequest(`/api/cart/items/${productId}`, {
      method: 'PUT',
      body: { quantity },
    });
    setCart(res.data);
    return res.data;
  };

  const removeItem = async (productId) => {
    const res = await apiRequest(`/api/cart/items/${productId}`, {
      method: 'DELETE',
    });
    setCart(res.data);
    return res.data;
  };

  const clearCart = async () => {
    const res = await apiRequest('/api/cart', { method: 'DELETE' });
    setCart(res.data);
    return res.data;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

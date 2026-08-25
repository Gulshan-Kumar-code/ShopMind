"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { CartLine } from "@/types";

type CartPayload = {
  id: string;
  items: CartLine[];
};

export function useCart(enabled = true) {
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);

    const response = await fetch("/api/cart", { cache: "no-store" });
    if (response.status === 401) {
      setCart(null);
      setLoading(false);
      return;
    }

    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error ?? "Unable to load cart.");
      setLoading(false);
      return;
    }

    setCart(payload.cart);
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const setItemQuantity = useCallback(
    async (
      productId: string,
      quantity: number,
      mode: "set" | "increment" = "set"
    ) => {
      setError(null);
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity, mode })
      });
      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Unable to update cart.");
        throw new Error(payload.error ?? "Unable to update cart.");
      }

      setCart(payload.cart);
      return payload.cart as CartPayload;
    },
    []
  );

  const addItem = useCallback(
    async (productId: string, quantity = 1) => {
      return setItemQuantity(productId, quantity, "increment");
    },
    [setItemQuantity]
  );

  const removeItem = useCallback(async (itemId: string) => {
    setError(null);
    const response = await fetch(`/api/cart/${itemId}`, { method: "DELETE" });
    const payload = await response.json();

    if (!response.ok) {
      setError(payload.error ?? "Unable to remove item.");
      throw new Error(payload.error ?? "Unable to remove item.");
    }

    await loadCart();
  }, [loadCart]);

  const checkout = useCallback(async () => {
    setError(null);
    const response = await fetch("/api/checkout", { method: "POST" });
    const payload = await response.json();

    if (!response.ok) {
      setError(payload.error ?? "Unable to start checkout.");
      throw new Error(payload.error ?? "Unable to start checkout.");
    }

    window.location.href = payload.url;
  }, []);

  const itemCount = useMemo(
    () => cart?.items.reduce((count, item) => count + item.quantity, 0) ?? 0,
    [cart?.items]
  );

  const subtotal = useMemo(
    () =>
      cart?.items.reduce(
        (total, item) => total + item.product.price * item.quantity,
        0
      ) ?? 0,
    [cart?.items]
  );

  return {
    cart,
    loading,
    error,
    itemCount,
    subtotal,
    loadCart,
    addItem,
    setItemQuantity,
    removeItem,
    checkout
  };
}

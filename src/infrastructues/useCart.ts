"use client";

import { useCallback, useMemo, useSyncExternalStore, useEffect } from "react";
import type { Product } from "@/core/types";
import {
  addCartItem,
  calculateCartSubtotal,
  clearCart,
  readCart,
  removeCartItem,
  updateCartQuantity,
  writeCart,
  type CartStateItem,
} from "@/infrastructues/cart";
import { getSessionId } from "@/infrastructues/session";

export function useCart() {
  const cartSnapshot = useSyncExternalStore(
    (onStoreChange) => {
      const sync = () => onStoreChange();
      if (typeof window === "undefined") return () => undefined;
      window.addEventListener("phongvu-cart-change", sync);
      window.addEventListener("storage", sync);
      return () => {
        window.removeEventListener("phongvu-cart-change", sync);
        window.removeEventListener("storage", sync);
      };
    },
    () =>
      typeof window === "undefined"
        ? "[]"
        : (window.localStorage.getItem("phongvu-storefront-cart") ?? "[]"),
    () => "[]",
  );

  const items = useMemo(() => {
    try {
      return JSON.parse(cartSnapshot) as CartStateItem[];
    } catch {
      return [];
    }
  }, [cartSnapshot]);

  useEffect(() => {
    // Skip sync if SSR
    if (typeof window === "undefined") return;
    const sessionId = getSessionId();
    if (!sessionId) return;

    fetch("/api/cart/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId,
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
      }),
    }).catch(console.error);
  }, [items]);

  const addProduct = useCallback((product: Product, quantity = 1) => {
    addCartItem(product, quantity);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("phongvu-cart-added", {
          detail: {
            productId: product.id,
            productImageUrl: product.imageUrls?.[0],
            productName: product.name,
            quantity: Math.max(1, Math.trunc(quantity)),
          },
        }),
      );
    }
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    writeCart(updateCartQuantity(readCart(), productId, quantity));
  }, []);

  const removeProduct = useCallback((productId: string) => {
    writeCart(removeCartItem(readCart(), productId));
  }, []);

  const emptyCart = useCallback(() => {
    clearCart();
  }, []);

  const subtotal = useMemo(() => calculateCartSubtotal(items), [items]);
  const count = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );

  return {
    items,
    count,
    subtotal,
    addProduct,
    setQuantity,
    removeProduct,
    emptyCart,
  };
}

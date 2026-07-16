"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/infrastructues/useCart";
import { getSessionId } from "@/infrastructues/session";

export function CartSyncProvider() {
  const { items } = useCart();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    
    if (typeof window === "undefined") return;
    const sessionId = getSessionId();
    if (!sessionId) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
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
    }, 500);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [items]);

  return null;
}

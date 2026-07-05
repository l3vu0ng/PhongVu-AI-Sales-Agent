import type { Product } from "@/core/types";

export type CartStateItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  productSnapshot: Product;
};

export function getProductPrice(product: Product): number {
  return product.priceSale ?? product.priceOriginal;
}

export function normalizeCartItem(
  product: Product,
  quantity = 1,
): CartStateItem {
  return {
    productId: product.id,
    quantity: Math.max(1, Math.trunc(quantity)),
    unitPrice: getProductPrice(product),
    productSnapshot: product,
  };
}

export function calculateCartSubtotal(items: CartStateItem[]): number {
  return items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  );
}

export function toCheckoutItems(items: CartStateItem[]) {
  return items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    productSnapshot: item.productSnapshot,
  }));
}

export function updateCartQuantity(
  items: CartStateItem[],
  productId: string,
  quantity: number,
): CartStateItem[] {
  const nextQuantity = Math.max(1, Math.trunc(quantity));
  return items.map((item) =>
    item.productId === productId ? { ...item, quantity: nextQuantity } : item,
  );
}

export function removeCartItem(
  items: CartStateItem[],
  productId: string,
): CartStateItem[] {
  return items.filter((item) => item.productId !== productId);
}

const CART_KEY = "phongvu-storefront-cart";
const SESSION_KEY = "phongvu-storefront-session";

export function getSessionId(): string {
  if (typeof window === "undefined") return "server-session";
  const existing = window.localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const next = crypto.randomUUID();
  window.localStorage.setItem(SESSION_KEY, next);
  return next;
}

export function readCart(): CartStateItem[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(CART_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as CartStateItem[];
  } catch {
    return [];
  }
}

export function writeCart(items: CartStateItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("phongvu-cart-change"));
}

export function clearCart() {
  writeCart([]);
}

export function addCartItem(product: Product, quantity = 1): CartStateItem[] {
  const current = readCart();
  const existing = current.find((item) => item.productId === product.id);
  const next = existing
    ? current.map((item) =>
        item.productId === product.id
          ? { ...item, quantity: item.quantity + Math.max(1, quantity) }
          : item,
      )
    : [...current, normalizeCartItem(product, quantity)];
  writeCart(next);
  return next;
}

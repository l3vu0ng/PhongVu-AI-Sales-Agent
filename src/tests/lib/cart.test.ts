import { describe, expect, it } from "vitest";
import { testProduct } from "@/tests/fixtures/products";
import {
  calculateCartSubtotal,
  normalizeCartItem,
  removeCartItem,
  toCheckoutItems,
  type CartStateItem,
  updateCartQuantity,
} from "@/lib/cart";

describe("cart utilities", () => {
  it("normalizes a product into a cart item snapshot", () => {
    expect(normalizeCartItem(testProduct, 2)).toMatchObject({
      productId: testProduct.id,
      quantity: 2,
      unitPrice: 22990000,
      productSnapshot: { id: testProduct.id },
    });
  });

  it("calculates subtotal from quantity and unit price", () => {
    const items: CartStateItem[] = [
      normalizeCartItem(testProduct, 2),
      {
        ...normalizeCartItem(testProduct, 1),
        productId: "other",
        unitPrice: 1000,
      },
    ];

    expect(calculateCartSubtotal(items)).toBe(45981000);
  });

  it("builds checkout items without cart-only fields", () => {
    const item = normalizeCartItem(testProduct, 1);

    expect(toCheckoutItems([item])).toEqual([
      {
        productId: testProduct.id,
        quantity: 1,
        unitPrice: 22990000,
        productSnapshot: testProduct,
      },
    ]);
  });

  it("updates quantity and removes items immutably", () => {
    const item = normalizeCartItem(testProduct, 1);
    const updated = updateCartQuantity([item], testProduct.id, 3);

    expect(updated[0].quantity).toBe(3);
    expect(item.quantity).toBe(1);
    expect(removeCartItem(updated, testProduct.id)).toEqual([]);
  });
});

import { describe, expect, it, vi } from "vitest";
import type { CartItem } from "@/core/types";
import {
  createAddToCartTool,
  createRemoveFromCartTool,
} from "@/server/agent/tools/cartTools";

const context = { sessionId: "session-1", roles: [] };

const cartItem: CartItem = {
  id: "cart-item-1",
  sessionId: "session-1",
  productId: "product-1",
  quantity: 1,
  addedAt: new Date("2026-07-01T00:00:00.000Z"),
};

describe("add_to_cart tool", () => {
  it("defaults the quantity to one when it is not provided", async () => {
    const commerce = { addToCart: vi.fn().mockResolvedValue(cartItem) };
    const tool = createAddToCartTool({ commerce });

    const result = await tool.execute({ productId: "product-1" }, context);

    expect(commerce.addToCart).toHaveBeenCalledWith({
      sessionId: "session-1",
      productId: "product-1",
      quantity: 1,
    });
    expect(result).toEqual(cartItem);
  });

  it("passes an explicit quantity through to the cart", async () => {
    const commerce = {
      addToCart: vi.fn().mockResolvedValue({ ...cartItem, quantity: 3 }),
    };
    const tool = createAddToCartTool({ commerce });

    await tool.execute({ productId: "product-1", quantity: 3 }, context);

    expect(commerce.addToCart).toHaveBeenCalledWith({
      sessionId: "session-1",
      productId: "product-1",
      quantity: 3,
    });
  });
});

describe("remove_from_cart tool", () => {
  it("removes the product for the current session", async () => {
    const commerce = {
      removeFromCart: vi
        .fn()
        .mockResolvedValue({ productId: "product-1", removed: true }),
    };
    const tool = createRemoveFromCartTool({ commerce });

    const result = await tool.execute({ productId: "product-1" }, context);

    expect(commerce.removeFromCart).toHaveBeenCalledWith({
      sessionId: "session-1",
      productId: "product-1",
    });
    expect(result).toEqual({ productId: "product-1", removed: true });
  });
});

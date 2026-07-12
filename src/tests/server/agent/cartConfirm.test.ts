import { describe, expect, it, vi } from "vitest";
import { confirmCartAction } from "@/server/agent/cartConfirm";

describe("cart confirmation", () => {
  it("adds to simulated cart only after explicit confirmation", async () => {
    const addToCart = vi.fn().mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      sessionId: "session-1",
      productId: "11111111-1111-4111-8111-111111111111",
      quantity: 2,
      addedAt: new Date("2026-07-04T00:00:00.000Z"),
    });
    const recordEvent = vi.fn().mockResolvedValue(undefined);

    const result = await confirmCartAction({
      commerce: { addToCart, removeFromCart: vi.fn(), recordEvent },
      sessionId: "session-1",
      confirmed: true,
      action: {
        type: "add_to_cart",
        productId: "11111111-1111-4111-8111-111111111111",
        quantity: 2,
      },
    });

    expect(addToCart).toHaveBeenCalledWith({
      sessionId: "session-1",
      productId: "11111111-1111-4111-8111-111111111111",
      quantity: 2,
    });
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        eventType: "add_to_cart",
        productId: "11111111-1111-4111-8111-111111111111",
      }),
    );
    expect(result).toHaveProperty("cartItem");
    if (!("cartItem" in result)) {
      throw new Error("Expected add-to-cart confirmation result");
    }
    expect(result.cartItem.quantity).toBe(2);
  });

  it("rejects cart mutation when confirmation is false", async () => {
    const addToCart = vi.fn();
    const removeFromCart = vi.fn();

    await expect(
      confirmCartAction({
        commerce: { addToCart, removeFromCart, recordEvent: vi.fn() },
        sessionId: "session-1",
        confirmed: false,
        action: {
          type: "add_to_cart",
          productId: "11111111-1111-4111-8111-111111111111",
          quantity: 1,
        },
      }),
    ).rejects.toThrow("Cart action requires explicit confirmation");

    expect(addToCart).not.toHaveBeenCalled();
    expect(removeFromCart).not.toHaveBeenCalled();
  });

  it("rejects cart removal when confirmation is false", async () => {
    const removeFromCart = vi.fn();

    await expect(
      confirmCartAction({
        commerce: { addToCart: vi.fn(), removeFromCart, recordEvent: vi.fn() },
        sessionId: "session-1",
        confirmed: false,
        action: {
          type: "remove_from_cart",
          productId: "11111111-1111-4111-8111-111111111111",
        },
      }),
    ).rejects.toThrow("Cart action requires explicit confirmation");

    expect(removeFromCart).not.toHaveBeenCalled();
  });

  it("removes only the intended product after explicit confirmation", async () => {
    const removeFromCart = vi.fn().mockResolvedValue({
      productId: "11111111-1111-4111-8111-111111111111",
      removed: true,
    });
    const recordEvent = vi.fn().mockResolvedValue(undefined);

    const result = await confirmCartAction({
      commerce: { addToCart: vi.fn(), removeFromCart, recordEvent },
      sessionId: "session-1",
      confirmed: true,
      action: {
        type: "remove_from_cart",
        productId: "11111111-1111-4111-8111-111111111111",
      },
    });

    expect(removeFromCart).toHaveBeenCalledWith({
      sessionId: "session-1",
      productId: "11111111-1111-4111-8111-111111111111",
    });
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        eventType: "agent_action",
        productId: "11111111-1111-4111-8111-111111111111",
        metadata: expect.objectContaining({ action: "remove_from_cart" }),
      }),
    );
    expect(result).toEqual({
      removedProductId: "11111111-1111-4111-8111-111111111111",
    });
  });
});

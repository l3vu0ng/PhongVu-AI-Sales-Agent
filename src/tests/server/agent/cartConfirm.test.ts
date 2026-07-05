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
      commerce: { addToCart, recordEvent },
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
    expect(result.cartItem.quantity).toBe(2);
  });

  it("rejects cart mutation when confirmation is false", async () => {
    const addToCart = vi.fn();

    await expect(
      confirmCartAction({
        commerce: { addToCart, recordEvent: vi.fn() },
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
  });
});

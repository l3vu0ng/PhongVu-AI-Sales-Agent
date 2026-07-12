import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cart/confirm/route";

vi.mock("@/infrastructues/supabase/adapter", () => ({
  commerceAdapter: {
    addToCart: vi.fn(),
    removeFromCart: vi.fn().mockResolvedValue({
      productId: "11111111-1111-4111-8111-111111111111",
      removed: true,
    }),
    recordEvent: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("POST /api/cart/confirm", () => {
  it("validates add-to-cart action payload shape", async () => {
    const response = await POST(
      new Request("http://localhost/api/cart/confirm", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "session-1",
          confirmed: true,
          action: { type: "compare" },
        }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "add_to_cart action with productId is required",
    });
  });

  it("confirms remove-from-cart actions", async () => {
    const response = await POST(
      new Request("http://localhost/api/cart/confirm", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "session-1",
          confirmed: true,
          action: {
            type: "remove_from_cart",
            productId: "11111111-1111-4111-8111-111111111111",
          },
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      removedProductId: "11111111-1111-4111-8111-111111111111",
    });
  });
});

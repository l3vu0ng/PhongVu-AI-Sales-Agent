import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/cart/confirm/route";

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
});

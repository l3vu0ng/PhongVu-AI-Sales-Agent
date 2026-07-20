import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cart/confirm/route";
import type { Product } from "@/core/types";

const mockProduct: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-123",
  name: "Mock Laptop Gaming",
  brand: "ASUS",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 23000000,
  installmentAvailable: true,
  specs: {},
  description: "Gaming laptop",
  imageUrls: [],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://example.com/mock",
  dataVersion: "v1",
  lastSeenAt: new Date(),
  confidence: 0.9,
  createdAt: new Date(),
  updatedAt: new Date(),
};

vi.mock("@/infrastructues/supabase/adapter", () => ({
  commerceAdapter: {
    addToCart: vi.fn(),
    removeFromCart: vi.fn().mockResolvedValue({
      productId: "11111111-1111-4111-8111-111111111111",
      removed: true,
    }),
    recordEvent: vi.fn().mockResolvedValue(undefined),
    getProductById: vi.fn(() => Promise.resolve(mockProduct)),
    getOrCreateConversation: vi.fn().mockResolvedValue({
      messages: [],
      agentContext: {
        pending: {
          kind: "confirm_cart_action",
          actionId: "action-123-uuid",
          action: {
            type: "remove_from_cart",
            actionId: "action-123-uuid",
            productId: "11111111-1111-4111-8111-111111111111",
          },
          expectedPrice: 23000000,
          expectedStockStatus: "in_stock",
          dataVersion: "v1",
          askedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          status: "pending",
        },
      },
    }),
    updateConversationContext: vi.fn().mockResolvedValue({}),
  },
}));

describe("POST /api/cart/confirm", () => {
  it("validates missing sessionId", async () => {
    const response = await POST(
      new Request("http://localhost/api/cart/confirm", {
        method: "POST",
        body: JSON.stringify({
          actionId: "action-123-uuid",
        }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "sessionId is required",
    });
  });

  it("validates missing actionId", async () => {
    const response = await POST(
      new Request("http://localhost/api/cart/confirm", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "session-1",
        }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "actionId is required",
    });
  });

  it("confirms remove-from-cart actions successfully", async () => {
    const response = await POST(
      new Request("http://localhost/api/cart/confirm", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "session-1",
          actionId: "action-123-uuid",
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      removedProductId: "11111111-1111-4111-8111-111111111111",
    });
  });
});

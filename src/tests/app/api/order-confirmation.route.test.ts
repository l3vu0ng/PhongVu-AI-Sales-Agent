import { beforeEach, describe, expect, it, vi } from "vitest";

const commerceAdapter = {
  getOrderConfirmation: vi.fn(),
};

vi.mock("@/infrastructues/supabase/adapter", () => ({ commerceAdapter }));

describe("GET /api/orders/[id]/confirmation", () => {
  beforeEach(() => {
    commerceAdapter.getOrderConfirmation.mockReset();
  });

  it("returns minimal order confirmation", async () => {
    commerceAdapter.getOrderConfirmation.mockResolvedValue({
      order: { id: "order-1", subtotal: 1000, status: "paid" },
      payment: { id: "payment-1", status: "paid", amount: 1000 },
      items: [],
    });
    const { GET } = await import("@/app/api/orders/[id]/confirmation/route");

    const response = await GET(
      new Request("http://localhost/api/orders/order-1/confirmation"),
      { params: Promise.resolve({ id: "order-1" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      order: { id: "order-1", status: "paid" },
      payment: { id: "payment-1" },
    });
  });

  it("returns 404 when order confirmation is missing", async () => {
    commerceAdapter.getOrderConfirmation.mockResolvedValue(null);
    const { GET } = await import("@/app/api/orders/[id]/confirmation/route");

    const response = await GET(
      new Request("http://localhost/api/orders/missing/confirmation"),
      { params: Promise.resolve({ id: "missing" }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: "order not found",
    });
  });
});

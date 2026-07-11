import { beforeEach, describe, expect, it, vi } from "vitest";
import { testProduct } from "@/tests/fixtures/products";

const commerceAdapter = {
  createOrder: vi.fn(),
  createOrderItems: vi.fn(),
  createPayment: vi.fn(),
  recordEvent: vi.fn(),
};

vi.mock("@/infrastructues/supabase/adapter", () => ({ commerceAdapter }));

const validPayload = {
  sessionId: "session-1",
  customer: {
    name: "Nguyen Van A",
    email: "a@example.com",
    phone: "0900000000",
    shippingAddress: "1 Le Loi, Quan 1, TP HCM",
  },
  items: [
    {
      productId: testProduct.id,
      quantity: 2,
      unitPrice: 22990000,
      productSnapshot: testProduct,
    },
  ],
  paymentMethod: "card",
};

describe("POST /api/checkout/payment", () => {
  beforeEach(() => {
    commerceAdapter.createOrder.mockReset();
    commerceAdapter.createOrderItems.mockReset();
    commerceAdapter.createPayment.mockReset();
    commerceAdapter.recordEvent.mockReset();
  });

  it("rejects empty carts before database writes", async () => {
    const { POST } = await import("@/app/api/checkout/payment/route");

    const response = await POST(
      new Request("http://localhost/api/checkout/payment", {
        method: "POST",
        body: JSON.stringify({ ...validPayload, items: [] }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "cart must contain at least one item",
    });
    expect(commerceAdapter.createOrder).not.toHaveBeenCalled();
  });

  it("creates order, order items, payment, and checkout event", async () => {
    commerceAdapter.createOrder.mockResolvedValue({
      id: "order-1",
      sessionId: "session-1",
      subtotal: 45980000,
      status: "paid",
    });
    commerceAdapter.createOrderItems.mockResolvedValue([]);
    commerceAdapter.createPayment.mockResolvedValue({
      id: "payment-1",
      orderId: "order-1",
      amount: 45980000,
      status: "paid",
      transactionId: "MOCK-123",
    });
    commerceAdapter.recordEvent.mockResolvedValue(undefined);
    const { POST } = await import("@/app/api/checkout/payment/route");

    const response = await POST(
      new Request("http://localhost/api/checkout/payment", {
        method: "POST",
        body: JSON.stringify(validPayload),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      orderId: "order-1",
      paymentId: "payment-1",
      status: "paid",
      amount: 45980000,
      transactionId: "MOCK-123",
    });
    expect(commerceAdapter.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        subtotal: 45980000,
        status: "paid",
      }),
    );
    expect(commerceAdapter.createOrderItems).toHaveBeenCalledWith(
      "order-1",
      expect.arrayContaining([
        expect.objectContaining({
          productId: testProduct.id,
          quantity: 2,
          unitPrice: 22990000,
        }),
      ]),
    );
    expect(commerceAdapter.recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        eventType: "purchase",
        metadata: expect.objectContaining({ orderId: "order-1" }),
      }),
    );
  });
});

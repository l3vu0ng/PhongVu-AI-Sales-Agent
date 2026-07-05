import type {
  CreateOrderItemInput,
  MockPaymentMethod,
  Product,
} from "@/core/types";
import {
  isSupabaseConfigurationError,
  supabaseConfigurationResponse,
} from "@/app/api/_utils";
import { commerceAdapter } from "@/lib/supabase/adapter";

const PAYMENT_METHODS: MockPaymentMethod[] = [
  "mock_card",
  "mock_bank_transfer",
  "mock_cod",
];

type CheckoutPayload = {
  sessionId?: string;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
    shippingAddress?: string;
  };
  items?: Array<{
    productId?: string;
    quantity?: number;
    unitPrice?: number;
    productSnapshot?: Product;
  }>;
  paymentMethod?: MockPaymentMethod;
};

function validatePayload(payload: CheckoutPayload):
  | { ok: true; items: CreateOrderItemInput[]; subtotal: number }
  | { ok: false; error: string } {
  if (!payload.sessionId?.trim()) return { ok: false, error: "sessionId is required" };
  if (!payload.customer?.name?.trim())
    return { ok: false, error: "customer name is required" };
  if (!payload.customer.shippingAddress?.trim())
    return { ok: false, error: "shipping address is required" };
  if (!payload.items?.length)
    return { ok: false, error: "cart must contain at least one item" };
  if (
    !payload.paymentMethod ||
    !PAYMENT_METHODS.includes(payload.paymentMethod)
  ) {
    return { ok: false, error: "paymentMethod is invalid" };
  }

  const items: CreateOrderItemInput[] = [];
  for (const item of payload.items) {
    const quantity = item.quantity;
    const unitPrice = item.unitPrice;
    if (!item.productId || !item.productSnapshot) {
      return { ok: false, error: "cart item product is required" };
    }
    if (!Number.isInteger(quantity) || quantity === undefined || quantity < 1) {
      return { ok: false, error: "cart item quantity must be positive" };
    }
    if (
      !Number.isFinite(unitPrice) ||
      unitPrice === undefined ||
      unitPrice < 0
    ) {
      return { ok: false, error: "cart item unitPrice must be valid" };
    }
    items.push({
      productId: item.productId,
      quantity,
      unitPrice,
      productSnapshot: item.productSnapshot,
    });
  }

  const subtotal = items.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0,
  );

  return { ok: true, items, subtotal };
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as CheckoutPayload;
  const validation = validatePayload(payload);

  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400 });
  }

  try {
    const status = payload.paymentMethod === "mock_cod" ? "pending" : "paid";
    const order = await commerceAdapter.createOrder({
      sessionId: payload.sessionId as string,
      customerName: payload.customer?.name as string,
      customerEmail: payload.customer?.email || undefined,
      customerPhone: payload.customer?.phone || undefined,
      shippingAddress: payload.customer?.shippingAddress as string,
      subtotal: validation.subtotal,
      status,
    });
    await commerceAdapter.createOrderItems(order.id, validation.items);
    const payment = await commerceAdapter.createMockPayment({
      orderId: order.id,
      provider: payload.paymentMethod as MockPaymentMethod,
      amount: validation.subtotal,
      status,
      mockTransactionId: `MOCK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    });
    await commerceAdapter.recordEvent({
      sessionId: payload.sessionId as string,
      eventType: "purchase",
      metadata: {
        orderId: order.id,
        paymentId: payment.id,
        amount: payment.amount,
      },
    });

    return Response.json({
      orderId: order.id,
      paymentId: payment.id,
      status: payment.status,
      amount: payment.amount,
      mockTransactionId: payment.mockTransactionId,
    });
  } catch (error) {
    console.error("Mock payment API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json(
      { error: "mock payment failed" },
      { status: 500 },
    );
  }
}

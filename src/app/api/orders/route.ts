import { NextResponse } from "next/server";
import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import type { CreateOrderInput, CreateOrderItemInput } from "@/core/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      sessionId,
      customerName,
      customerPhone,
      shippingAddress,
      subtotal,
      items,
    } = body;

    if (
      !sessionId ||
      !customerName ||
      !shippingAddress ||
      !items ||
      !Array.isArray(items)
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Create the order
    const orderInput: CreateOrderInput = {
      sessionId,
      customerName,
      customerPhone,
      shippingAddress,
      subtotal,
      status: "pending",
    };

    const order = await commerceAdapter.createOrder(orderInput);

    // Create the order items
    const orderItemsInput: CreateOrderItemInput[] = items.map(
      (item: CreateOrderItemInput) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        productSnapshot: item.productSnapshot,
      }),
    );

    await commerceAdapter.createOrderItems(order.id, orderItemsInput);

    return NextResponse.json({ success: true, orderId: order.id });
  } catch (error) {
    console.error("Order creation failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

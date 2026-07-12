import type { AgentAction, CartItem, Event } from "@/core/types";

type CartCommerce = {
  addToCart: (params: {
    sessionId: string;
    productId: string;
    quantity: number;
  }) => Promise<CartItem>;
  removeFromCart: (params: {
    sessionId: string;
    productId: string;
  }) => Promise<unknown>;
  recordEvent: (event: Omit<Event, "id" | "createdAt">) => Promise<unknown>;
};

export async function confirmCartAction(params: {
  commerce: CartCommerce;
  sessionId: string;
  confirmed: boolean;
  action: AgentAction;
}): Promise<{ cartItem: CartItem } | { removedProductId: string }> {
  if (!params.confirmed) {
    throw new Error("Cart action requires explicit confirmation");
  }

  if (!params.action.productId) {
    throw new Error("Unsupported cart action");
  }

  if (params.action.type === "remove_from_cart") {
    await params.commerce.removeFromCart({
      sessionId: params.sessionId,
      productId: params.action.productId,
    });

    await params.commerce.recordEvent({
      sessionId: params.sessionId,
      eventType: "agent_action",
      productId: params.action.productId,
      metadata: { action: "remove_from_cart" },
    });

    return { removedProductId: params.action.productId };
  }

  if (params.action.type !== "add_to_cart") {
    throw new Error("Unsupported cart action");
  }

  const quantity = params.action.quantity ?? 1;
  const cartItem = await params.commerce.addToCart({
    sessionId: params.sessionId,
    productId: params.action.productId,
    quantity,
  });

  await params.commerce.recordEvent({
    sessionId: params.sessionId,
    eventType: "add_to_cart",
    productId: params.action.productId,
    metadata: { quantity },
  });

  return { cartItem };
}

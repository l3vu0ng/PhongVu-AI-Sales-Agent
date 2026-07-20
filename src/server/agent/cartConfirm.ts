import type { CartItem, Event, Product } from "@/core/types";
import type { SessionStateService } from "./state/SessionState";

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
  getProductById: (productId: string) => Promise<Product | null>;
};

import type { ToolName } from "./toolRegistry";

export async function confirmCartAction(params: {
  commerce: CartCommerce;
  sessionId: string;
  sessionState: SessionStateService;
  actionId: string;
  executor: { boundExecute: <T>(name: ToolName, input: unknown) => Promise<T> };
}): Promise<{ cartItem: CartItem } | { removedProductId: string }> {
  const context = params.sessionState.getContext();
  const pending = context.pending;

  if (!pending || pending.kind !== "confirm_cart_action") {
    throw new Error("No pending cart action found for this session");
  }

  if (pending.actionId !== params.actionId) {
    throw new Error("Action ID mismatch or ownership validation failed");
  }

  if (new Date().toISOString() > pending.expiresAt) {
    throw new Error("Confirmation request has expired");
  }

  // Idempotency & duplicate protection
  if (pending.status === "consumed") {
    if (pending.action.type === "remove_from_cart") {
      return { removedProductId: pending.action.productId! };
    }
    return {
      cartItem: {
        id: "already-consumed",
        sessionId: params.sessionId,
        productId: pending.action.productId!,
        quantity: pending.action.quantity ?? 1,
        addedAt: new Date(),
      },
    };
  }

  if (pending.status === "processing") {
    throw new Error("Action is currently being processed");
  }

  // Stale snapshot check
  const currentProduct = await params.commerce.getProductById(
    pending.action.productId!,
  );
  if (!currentProduct) {
    throw new Error("Product no longer exists");
  }

  const currentPrice = currentProduct.priceSale ?? currentProduct.priceOriginal;
  const currentStock = currentProduct.stockStatus ?? "in_stock";

  if (
    currentPrice !== pending.expectedPrice ||
    currentStock !== pending.expectedStockStatus
  ) {
    // Reject and clear pending state to force re-evaluation
    params.sessionState.clearPendingAction();
    await params.sessionState.persistRequired();
    throw new Error(
      "Product price or stock status has changed, please re-confirm",
    );
  }

  // Transition to processing
  params.sessionState.setPendingAction({
    ...pending,
    status: "processing",
  });
  await params.sessionState.persistRequired();

  try {
    if (pending.action.type === "remove_from_cart") {
      await params.executor.boundExecute("remove_from_cart", {
        productId: pending.action.productId!,
      });

      await params.executor.boundExecute("record_event", {
        eventType: "agent_action",
        productId: pending.action.productId!,
        metadata: { action: "remove_from_cart" },
      });

      // Transition to consumed
      params.sessionState.setPendingAction({
        ...pending,
        status: "consumed",
      });
      await params.sessionState.persistRequired();

      return { removedProductId: pending.action.productId! };
    }

    if (pending.action.type === "add_to_cart") {
      const quantity = pending.action.quantity ?? 1;
      const cartItem = await params.executor.boundExecute<CartItem>(
        "add_to_cart",
        {
          productId: pending.action.productId!,
          quantity,
        },
      );

      await params.executor.boundExecute("record_event", {
        eventType: "add_to_cart",
        productId: pending.action.productId!,
        metadata: { quantity },
      });

      // Transition to consumed
      params.sessionState.setPendingAction({
        ...pending,
        status: "consumed",
      });
      await params.sessionState.persistRequired();

      return { cartItem };
    }

    throw new Error("Unsupported cart action");
  } catch (error) {
    // Transition to failed
    params.sessionState.setPendingAction({
      ...pending,
      status: "failed",
    });
    await params.sessionState.persistRequired();
    throw error;
  }
}

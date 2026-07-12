import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";

export function createAddToCartTool(params: {
  commerce: Pick<CommerceAdapter, "addToCart">;
}): AgentTool {
  return {
    name: "add_to_cart",
    description: "Add item to simulated cart after explicit confirmation.",
    requiresConfirmation: true,
    execute: (input) =>
      params.commerce.addToCart(
        input as { sessionId: string; productId: string; quantity: number },
      ),
  };
}

export function createRemoveFromCartTool(params: {
  commerce: Pick<CommerceAdapter, "removeFromCart">;
}): AgentTool {
  return {
    name: "remove_from_cart",
    description: "Remove item from simulated cart after explicit confirmation.",
    requiresConfirmation: true,
    execute: (input) =>
      params.commerce.removeFromCart(
        input as { sessionId: string; productId: string },
      ),
  };
}

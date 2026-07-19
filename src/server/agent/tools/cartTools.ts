import type { AgentTool } from "../toolRegistry";
import type { CommerceToolsPort } from "../application/ports/commerceTools";
import { z } from "zod";

export function createAddToCartTool(params: {
  commerce: Pick<CommerceToolsPort, "addToCart">;
}): AgentTool {
  return {
    name: "add_to_cart",
    description: "Add item to simulated cart after explicit confirmation.",
    inputSchema: z.object({
      productId: z.string(),
      quantity: z.number().optional(),
    }),
    riskLevel: "write",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: true,
    execute: (input, context) => {
      const args = input as { productId: string; quantity?: number };
      return params.commerce.addToCart({
        sessionId: context.sessionId,
        productId: args.productId,
        quantity: args.quantity ?? 1,
      });
    },
  };
}

export function createRemoveFromCartTool(params: {
  commerce: Pick<CommerceToolsPort, "removeFromCart">;
}): AgentTool {
  return {
    name: "remove_from_cart",
    description: "Remove item from simulated cart after explicit confirmation.",
    inputSchema: z.object({
      productId: z.string(),
    }),
    riskLevel: "write",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: true,
    execute: (input, context) => {
      const args = input as { productId: string };
      return params.commerce.removeFromCart({
        sessionId: context.sessionId,
        productId: args.productId,
      });
    },
  };
}

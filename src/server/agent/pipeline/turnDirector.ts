import type { AgentSalesContext } from "@/core/types";
import type { ChatInput } from "@/server/agent/chatInput";
import {
  evaluateSalesTurn,
  type QualificationField,
  type SalesPhase,
  type SalesTurnDecision,
} from "../domain/salesTurnPolicy";
import { routeChatIntent } from "./intentRouter";
import type { Intent } from "./types";

export type { QualificationField, SalesPhase };

export type DirectedSalesTurn = SalesTurnDecision & {
  intent: Intent;
  focusedProductId?: string;
};

function resolveFocusedProductId(
  input: ChatInput,
  context: AgentSalesContext | undefined,
): string | undefined {
  if (input.currentProductId) return input.currentProductId;

  const recommendation = context?.lastRecommendation;
  if (recommendation?.focusedProductId) {
    return recommendation.focusedProductId;
  }

  return recommendation?.productIds.length === 1
    ? recommendation.productIds[0]
    : undefined;
}

function enrichIntentWithContext(
  intent: Intent,
  input: ChatInput,
  context: AgentSalesContext | undefined,
): Intent {
  if (
    intent.type !== "product_discovery" ||
    intent.useCase ||
    context?.preferences?.category?.toLowerCase() !== "monitor"
  ) {
    return intent;
  }

  const size = input.message?.match(
    /\b(2[247]|3[024])\s*(?:inch|in|")?\b/i,
  )?.[1];
  return size ? { ...intent, useCase: `${size} inch monitor` } : intent;
}

export function directSalesTurn(
  input: ChatInput,
  context?: AgentSalesContext,
): DirectedSalesTurn {
  const focusedProductId = resolveFocusedProductId(input, context);
  const intent = enrichIntentWithContext(
    routeChatIntent({
      ...input,
      currentProductId: input.currentProductId ?? focusedProductId,
    }),
    input,
    context,
  );
  const decision = evaluateSalesTurn(intent, context);

  return {
    intent,
    focusedProductId,
    ...decision,
  };
}

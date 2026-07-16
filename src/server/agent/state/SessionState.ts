import type {
  AgentPayload,
  AgentSalesContext,
  ConversationMessage,
} from "@/core/types";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import {
  type ExtractedCustomerCriteria,
  extractCustomerCriteria,
  mergeSessionPreferences,
} from "../pipeline/customerCriteria";

function extractProductIdsFromPayloads(payloads: AgentPayload[] | undefined) {
  const productCards = payloads?.find(
    (payload) => payload.type === "product_cards",
  );
  if (!productCards || productCards.type !== "product_cards") {
    return [];
  }

  return productCards.products
    .map((card) => card.product.id)
    .filter((id): id is string => Boolean(id));
}

export class SessionStateService {
  private context: AgentSalesContext;

  constructor(
    public readonly sessionId: string,
    private commerce: Pick<CommerceAdapter, "updateConversationContext">,
    initialContext?: AgentSalesContext,
  ) {
    this.context = initialContext ? structuredClone(initialContext) : {};
  }

  static hydrate(
    sessionId: string,
    commerce: Pick<CommerceAdapter, "updateConversationContext">,
    messages: ConversationMessage[],
    initialContext?: AgentSalesContext,
  ): SessionStateService {
    let hydratedContext = initialContext ? structuredClone(initialContext) : {};

    // 1. Anchor to recent recommendations
    if (!hydratedContext.lastRecommendation?.productIds?.length) {
      for (const message of [...messages].reverse()) {
        if (message.role !== "assistant") continue;

        const productIds = [
          ...extractProductIdsFromPayloads(message.payloads),
          ...extractProductIdsFromPayloads(
            message.payload ? [message.payload] : undefined,
          ),
        ];

        if (productIds.length) {
          hydratedContext = {
            ...hydratedContext,
            lastRecommendation: {
              productIds: Array.from(new Set(productIds)),
            },
          };
          break;
        }
      }
    }

    // 2. Recover preferences from recent messages
    let recoveredPreferences = hydratedContext.preferences;
    for (const message of messages.slice(-6)) {
      if (message.role !== "user" || !message.content.trim()) continue;
      recoveredPreferences = mergeSessionPreferences(
        recoveredPreferences,
        extractCustomerCriteria(message.content),
      );
    }

    if (recoveredPreferences) {
      hydratedContext = {
        ...hydratedContext,
        preferences: {
          ...recoveredPreferences,
          language: hydratedContext.preferences?.language,
        },
      };
    }

    return new SessionStateService(sessionId, commerce, hydratedContext);
  }

  getContext(): AgentSalesContext {
    return structuredClone(this.context);
  }

  mergePreferences(preferences: ExtractedCustomerCriteria): void {
    this.context.preferences = mergeSessionPreferences(
      this.context.preferences,
      preferences,
    );
  }

  setRecommendation(productIds: string[]): void {
    this.context.lastRecommendation = { productIds };
  }

  setPendingAction(pending: AgentSalesContext["pending"]): void {
    this.context.pending = pending;
  }

  clearPendingAction(): void {
    this.context.pending = undefined;
  }

  recordFailure(): number {
    const current = this.context.failureCount ?? 0;
    this.context.failureCount = current + 1;
    return this.context.failureCount;
  }

  clearFailures(): void {
    this.context.failureCount = 0;
  }

  async persistRequired(): Promise<void> {
    await this.commerce.updateConversationContext(this.sessionId, this.context);
  }

  async persistBestEffort(): Promise<void> {
    try {
      await this.persistRequired();
    } catch (error) {
      console.warn(
        `[SessionStateService] Failed to persist state for session ${this.sessionId}`,
        error,
      );
    }
  }

  async persist(): Promise<void> {
    await this.persistBestEffort();
  }
}

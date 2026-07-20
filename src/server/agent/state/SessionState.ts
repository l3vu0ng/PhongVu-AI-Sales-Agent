import type {
  AgentPayload,
  AgentSalesContext,
  ConversationMessage,
} from "@/core/types";
import type { ConversationContextStore } from "../application/ports/conversationContextStore";
import { SalesConversation } from "../domain/salesConversation";
import { mergeSessionPreferences } from "../domain/preferences";
import {
  type ExtractedCustomerCriteria,
  extractCustomerCriteria,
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
  private conversation: SalesConversation;

  constructor(
    public readonly sessionId: string,
    private contextStore: ConversationContextStore,
    initialContext?: AgentSalesContext,
  ) {
    this.conversation = new SalesConversation(initialContext);
  }

  static hydrate(
    sessionId: string,
    contextStore: ConversationContextStore,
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

    return new SessionStateService(sessionId, contextStore, hydratedContext);
  }

  getContext(): AgentSalesContext {
    return this.conversation.snapshot();
  }

  mergePreferences(preferences: ExtractedCustomerCriteria): void {
    this.conversation.mergePreferences(preferences);
  }

  setRecommendation(productIds: string[]): void {
    this.conversation.setRecommendation(productIds);
  }

  focusRecommendation(productId: string): void {
    this.conversation.focusRecommendation(productId);
  }

  setPendingAction(pending: AgentSalesContext["pending"]): void {
    this.conversation.setPendingAction(pending);
  }

  clearPendingAction(): void {
    this.conversation.clearPendingAction();
  }

  recordFailure(): number {
    return this.conversation.recordFailure();
  }

  clearFailures(): void {
    this.conversation.clearFailures();
  }

  async persistRequired(): Promise<void> {
    await this.contextStore.updateConversationContext(
      this.sessionId,
      this.conversation.snapshot(),
    );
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

import type { AgentSalesContext } from "@/core/types";
import {
  mergeSessionPreferences,
  type CustomerPreferencePatch,
} from "./preferences";

export class SalesConversation {
  private context: AgentSalesContext;

  constructor(initialContext?: AgentSalesContext) {
    this.context = initialContext ? structuredClone(initialContext) : {};
  }

  snapshot(): AgentSalesContext {
    return structuredClone(this.context);
  }

  mergePreferences(preferences: CustomerPreferencePatch): void {
    this.context.preferences = mergeSessionPreferences(
      this.context.preferences,
      preferences,
    );
  }

  setRecommendation(productIds: string[]): void {
    this.context.lastRecommendation = { productIds: [...productIds] };
  }

  focusRecommendation(productId: string): void {
    const recommendation = this.context.lastRecommendation;
    if (!recommendation?.productIds.includes(productId)) return;

    this.context.lastRecommendation = {
      ...recommendation,
      focusedProductId: productId,
    };
  }

  setPendingAction(pending: AgentSalesContext["pending"]): void {
    this.context.pending = pending ? structuredClone(pending) : undefined;
  }

  clearPendingAction(): void {
    this.context.pending = undefined;
  }

  recordFailure(): number {
    this.context.failureCount = (this.context.failureCount ?? 0) + 1;
    return this.context.failureCount;
  }

  clearFailures(): void {
    this.context.failureCount = 0;
  }
}

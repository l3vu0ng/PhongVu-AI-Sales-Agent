import { describe, it, expect, vi } from "vitest";
import { SessionStateService } from "@/server/agent/state/SessionState";
import type { ConversationContextStore } from "@/server/agent/application/ports/conversationContextStore";
import type { ConversationMessage, Product } from "@/core/types";

describe("SessionStateService", () => {
  const mockCommerce = {
    updateConversationContext: vi.fn(),
  } satisfies ConversationContextStore;

  it("hydrates without messages or context", () => {
    const service = SessionStateService.hydrate("s1", mockCommerce, []);
    expect(service.getContext()).toEqual({});
  });

  it("hydrates and extracts preferences from recent messages", () => {
    const messages: ConversationMessage[] = [
      {
        id: "1",
        timestamp: new Date(),
        role: "user",
        content: "I want a gaming laptop under 30 million",
      },
    ];

    const service = SessionStateService.hydrate("s1", mockCommerce, messages);
    expect(service.getContext().preferences).toMatchObject({
      budgetMax: 30000000,
      useCase: "gaming",
      category: "Laptop",
    });
  });

  it("anchors to recent recommendations", () => {
    const messages: ConversationMessage[] = [
      {
        id: "1",
        timestamp: new Date(),
        role: "assistant",
        content: "Here are some laptops",
        payloads: [
          {
            type: "product_cards",
            products: [
              { product: { id: "p1" } as unknown as Product, reasonCodes: [] },
              { product: { id: "p2" } as unknown as Product, reasonCodes: [] },
            ],
          },
        ],
      },
    ];

    const service = SessionStateService.hydrate("s1", mockCommerce, messages);
    expect(service.getContext().lastRecommendation?.productIds).toEqual([
      "p1",
      "p2",
    ]);
  });

  it("updates and persists context correctly", async () => {
    const service = new SessionStateService("s1", mockCommerce);
    service.mergePreferences({
      category: "Monitor",
      needsBudgetAndUseCase: false,
    });
    service.setPendingAction({
      kind: "collect_budget_use_case",
      missingFields: ["budgetMax"],
      askedAt: "now",
      sourceIntent: "product_discovery",
    });
    service.recordFailure();

    const ctx = service.getContext();
    expect(ctx.preferences?.category).toBe("Monitor");
    expect(ctx.pending?.kind).toBe("collect_budget_use_case");
    expect(ctx.failureCount).toBe(1);

    await service.persist();
    expect(mockCommerce.updateConversationContext).toHaveBeenCalledWith(
      "s1",
      ctx,
    );
  });

  it("prevents nested mutations on retrieved context", () => {
    const initialContext = {
      preferences: { category: "Laptop", preferredBrands: ["ASUS"] },
    };
    const service = new SessionStateService("s1", mockCommerce, initialContext);

    // Attempt mutation on retrieved context
    const context = service.getContext();
    if (context.preferences?.preferredBrands) {
      context.preferences.preferredBrands.push("HP");
    }
    expect(service.getContext().preferences?.preferredBrands).not.toContain(
      "HP",
    );

    // Attempt mutation on initialContext reference passed to constructor
    initialContext.preferences.preferredBrands.push("Dell");
    expect(service.getContext().preferences?.preferredBrands).not.toContain(
      "Dell",
    );
  });
});

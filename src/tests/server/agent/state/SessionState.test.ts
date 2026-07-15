import { describe, it, expect, vi } from "vitest";
import { SessionStateService } from "@/server/agent/state/SessionState";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import type { ConversationMessage } from "@/core/types";

describe("SessionStateService", () => {
  const mockCommerce = {
    updateConversationContext: vi.fn(),
  } as unknown as Pick<CommerceAdapter, "updateConversationContext">;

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
              { product: { id: "p1" } as any, reasonCodes: [] },
              { product: { id: "p2" } as any, reasonCodes: [] },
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
    service.mergePreferences({ category: "Monitor", needsBudgetAndUseCase: false });
    service.setPendingAction({ kind: "collect_budget_use_case", missingFields: ["budgetMax"], askedAt: "now", sourceIntent: "product_discovery" });
    service.recordFailure();

    const ctx = service.getContext();
    expect(ctx.preferences?.category).toBe("Monitor");
    expect(ctx.pending?.kind).toBe("collect_budget_use_case");
    expect(ctx.failureCount).toBe(1);

    await service.persist();
    expect(mockCommerce.updateConversationContext).toHaveBeenCalledWith("s1", ctx);
  });
});

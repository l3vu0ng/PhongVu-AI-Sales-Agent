import { describe, expect, it, vi } from "vitest";
import { handleSalesTurn } from "@/server/agent/application/handleSalesTurn";
import { SessionStateService } from "@/server/agent/state/SessionState";
import { testProduct } from "@/tests/fixtures/products";

describe("handleSalesTurn", () => {
  it("applies planner recommendations to the action result and short-term state", async () => {
    const contextStore = { updateConversationContext: vi.fn() };
    const sessionState = new SessionStateService("s1", contextStore);
    const orchestrationEvidence = {
      source: "tinyfish",
      content: "external evidence",
    };

    const result = await handleSalesTurn({
      directedTurn: {
        intent: {
          type: "product_discovery",
          query: "gaming laptop",
          category: "Laptop",
          priceMax: 30_000_000,
        },
        phase: "recommendation",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "gaming laptop",
      executor: { boundExecute: vi.fn() },
      sessionState,
      plannerResult: {
        evidence: [{ source: "planner", content: "planned" }],
        rawResult: {
          recommend_products: [
            { product: testProduct, score: 100, reasonCodes: ["match"] },
          ],
        },
      },
      orchestrationEvidence: [orchestrationEvidence],
    });

    expect(result.products).toEqual([testProduct]);
    expect(result.evidence).toEqual([
      { source: "planner", content: "planned" },
      orchestrationEvidence,
    ]);
    expect(sessionState.getContext()).toMatchObject({
      preferences: { category: "Laptop", budgetMax: 30_000_000 },
      lastRecommendation: { productIds: [testProduct.id] },
      failureCount: 0,
    });
    expect(contextStore.updateConversationContext).toHaveBeenCalledOnce();
  });

  it("falls back to deterministic intent handling when no planner result exists", async () => {
    const sessionState = new SessionStateService("s1", {
      updateConversationContext: vi.fn(),
    });

    const result = await handleSalesTurn({
      directedTurn: {
        intent: { type: "greeting", message: "hello" },
        phase: "opening",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "hello",
      executor: { boundExecute: vi.fn() },
      sessionState,
    });

    expect(result).toEqual({});
  });
});

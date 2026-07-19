import { describe, expect, it, vi } from "vitest";
import { handleSalesTurn } from "@/server/agent/application/handleSalesTurn";
import { SessionStateService } from "@/server/agent/state/SessionState";
import { testMonitor, testProduct } from "@/tests/fixtures/products";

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

  it("returns compare_products results without touching recommendation state", async () => {
    const sessionState = new SessionStateService("s1", {
      updateConversationContext: vi.fn(),
    });

    const result = await handleSalesTurn({
      directedTurn: {
        intent: { type: "comparison", query: "compare", category: "Laptop" },
        phase: "recommendation",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "compare",
      executor: { boundExecute: vi.fn() },
      sessionState,
      plannerResult: {
        evidence: [],
        rawResult: { compare_products: [testProduct, testMonitor] },
      },
    });

    expect(result.products).toEqual([testProduct, testMonitor]);
    expect(sessionState.getContext().lastRecommendation).toBeUndefined();
  });

  it("merges preferences for comparison recommendations", async () => {
    const sessionState = new SessionStateService("s1", {
      updateConversationContext: vi.fn(),
    });
    const mergeSpy = vi.spyOn(sessionState, "mergePreferences");

    await handleSalesTurn({
      directedTurn: {
        intent: {
          type: "comparison",
          query: "compare",
          category: "Laptop",
          priceMax: 30_000_000,
        },
        phase: "recommendation",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "compare",
      executor: { boundExecute: vi.fn() },
      sessionState,
      plannerResult: {
        evidence: [],
        rawResult: {
          recommend_products: [
            { product: testProduct, score: 1, reasonCodes: ["match"] },
          ],
        },
      },
    });

    expect(mergeSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        budgetMax: 30_000_000,
        needsBudgetAndUseCase: false,
      }),
    );
  });

  it("skips the preference merge for non-discovery intents", async () => {
    const sessionState = new SessionStateService("s1", {
      updateConversationContext: vi.fn(),
    });
    const mergeSpy = vi.spyOn(sessionState, "mergePreferences");

    const result = await handleSalesTurn({
      directedTurn: {
        intent: {
          type: "product_action",
          query: "check price",
          action: "check_price",
        },
        phase: "recommendation",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "check price",
      executor: { boundExecute: vi.fn() },
      sessionState,
      plannerResult: {
        evidence: [],
        rawResult: {
          recommend_products: [
            { product: testProduct, score: 1, reasonCodes: ["match"] },
          ],
        },
      },
    });

    expect(result.products).toEqual([testProduct]);
    expect(mergeSpy).not.toHaveBeenCalled();
    expect(sessionState.getContext().lastRecommendation?.productIds).toEqual([
      testProduct.id,
    ]);
  });

  it("appends orchestration evidence when the action result has none of its own", async () => {
    const sessionState = new SessionStateService("s1", {
      updateConversationContext: vi.fn(),
    });

    const result = await handleSalesTurn({
      directedTurn: {
        intent: { type: "greeting", message: "hi" },
        phase: "opening",
        qualification: { requiredFields: [], missingFields: [] },
      },
      sessionId: "s1",
      rawMessage: "hi",
      executor: { boundExecute: vi.fn() },
      sessionState,
      orchestrationEvidence: [{ source: "tinyfish", content: "external" }],
    });

    expect(result.evidence).toEqual([
      { source: "tinyfish", content: "external" },
    ]);
  });
});

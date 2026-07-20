import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleIntent } from "@/server/agent/pipeline/intentHandler";
import { SessionStateService } from "@/server/agent/state/SessionState";
import type { ToolExecutorPort } from "@/server/agent/application/ports/toolExecutor";
import type {
  DirectedSalesTurn,
  QualificationField,
} from "@/server/agent/pipeline/turnDirector";
import type { AgentSalesContext } from "@/core/types";
import type { RankedProduct } from "@/server/recommendation/reranker";
import {
  testMonitor,
  testProduct,
  testPromotion,
} from "@/tests/fixtures/products";

const rankedLaptop: RankedProduct = {
  product: testProduct,
  score: 42,
  reasonCodes: ["budget_fit"],
};

function makeSessionState(initial?: AgentSalesContext) {
  const contextStore = {
    updateConversationContext: vi.fn().mockResolvedValue(undefined),
  };
  const sessionState = new SessionStateService(
    "session-1",
    contextStore,
    initial,
  );
  return { sessionState, contextStore };
}

function makeExecutor(handlers: Record<string, unknown>) {
  const boundExecute = vi.fn(
    (name: string, input: unknown): Promise<unknown> => {
      const handler = handlers[name];
      if (handler instanceof Error) return Promise.reject(handler);
      if (typeof handler === "function") {
        return Promise.resolve((handler as (value: unknown) => unknown)(input));
      }
      if (handler === undefined) {
        return Promise.reject(new Error(`Unexpected tool call: ${name}`));
      }
      return Promise.resolve(handler);
    },
  );
  return {
    executor: { boundExecute } as unknown as ToolExecutorPort,
    boundExecute,
  };
}

function directedTurn(
  intent: DirectedSalesTurn["intent"],
  missingFields: QualificationField[],
): DirectedSalesTurn {
  return {
    intent,
    phase: "recommendation",
    qualification: { requiredFields: [], missingFields },
  };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("handleIntent · greeting and checkout boundary", () => {
  it("returns an empty result for greetings", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({});

    const result = await handleIntent(
      { type: "greeting", message: "hello" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result).toEqual({});
  });

  it("declines to handle checkout details and offers guidance", async () => {
    const { sessionState } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({});

    const result = await handleIntent(
      { type: "checkout_boundary", query: "pay now" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain(
      "fill shipping and payment information yourself",
    );
    expect(boundExecute).not.toHaveBeenCalled();
  });
});

describe("handleIntent · handoff", () => {
  it("hands off to a human when the customer requests it", async () => {
    const { sessionState } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({ handoff_to_human: {} });

    const result = await handleIntent(
      {
        type: "handoff",
        reason: "customer_requested",
        query: "speak to staff",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(boundExecute).toHaveBeenCalledWith("handoff_to_human", {
      reason: "customer_requested",
      summary: "speak to staff",
    });
    expect(result).toEqual({
      handoffReason: "customer_requested",
      handoffSummary: "speak to staff",
    });
  });

  it("returns a Vietnamese fallback when the handoff tool fails", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      handoff_to_human: new Error("downstream down"),
    });

    const result = await handleIntent(
      { type: "handoff", reason: "customer_requested", query: "help" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain(
      "chưa thể kết nối tư vấn viên",
    );
  });

  it("returns handoff details directly for non-customer reasons", async () => {
    const { sessionState } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({});

    const result = await handleIntent(
      { type: "handoff", reason: "no_product_data", query: "rare item" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(boundExecute).not.toHaveBeenCalled();
    expect(result).toEqual({
      handoffReason: "no_product_data",
      handoffSummary: "rare item",
    });
  });
});

describe("handleIntent · knowledge search", () => {
  it("returns at most five evidence items", async () => {
    const evidence = Array.from({ length: 7 }, (_, index) => ({
      source: "docs",
      content: `doc ${index}`,
    }));
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({ rag_knowledge_search: evidence });

    const result = await handleIntent(
      { type: "knowledge_search", query: "warranty" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.evidence).toHaveLength(5);
  });

  it("asks a follow-up when there are no results", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({ rag_knowledge_search: [] });

    const result = await handleIntent(
      { type: "knowledge_search", query: "warranty" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain("bảo hành");
  });

  it("asks a follow-up when the search tool fails", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      rag_knowledge_search: new Error("rag down"),
    });

    const result = await handleIntent(
      { type: "knowledge_search", query: "warranty" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain("bảo hành");
  });
});

describe("handleIntent · cart action", () => {
  it("asks which product to add when no product can be resolved", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({});

    const result = await handleIntent(
      { type: "cart_action", action: "add_to_cart", quantity: 1 },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "Which product would you like to add to your cart?",
    );
  });

  it("creates and persists a pending cart action after resolving the product", async () => {
    const { sessionState, contextStore } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({
      get_product_details: testProduct,
    });

    const result = await handleIntent(
      {
        type: "cart_action",
        action: "add_to_cart",
        productId: testProduct.id,
        quantity: 2,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(boundExecute).toHaveBeenCalledWith("get_product_details", {
      productId: testProduct.id,
    });
    expect(result.pendingAction?.action).toMatchObject({
      type: "add_to_cart",
      productId: testProduct.id,
      quantity: 2,
    });
    expect(result.pendingAction?.explanation).toContain("confirmation");
    expect(sessionState.getContext().pending?.kind).toBe("confirm_cart_action");
    expect(contextStore.updateConversationContext).toHaveBeenCalled();
  });

  it("resolves the product from the last recommendation when only an index is given", async () => {
    const { sessionState } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id, testMonitor.id] },
    });
    const { executor, boundExecute } = makeExecutor({
      get_product_details: (input: unknown) =>
        (input as { productId: string }).productId === testMonitor.id
          ? testMonitor
          : testProduct,
    });

    const result = await handleIntent(
      {
        type: "cart_action",
        action: "add_to_cart",
        selectedIndex: 1,
        quantity: 1,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(boundExecute).toHaveBeenCalledWith("get_product_details", {
      productId: testMonitor.id,
    });
    expect(result.pendingAction?.action).toMatchObject({
      productId: testMonitor.id,
    });
  });

  it("throws when the resolved product no longer exists", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({ get_product_details: null });

    await expect(
      handleIntent(
        {
          type: "cart_action",
          action: "add_to_cart",
          productId: "gone",
          quantity: 1,
        },
        "session-1",
        executor,
        { sessionState },
      ),
    ).rejects.toThrow("Product not found: gone");
  });
});

describe("handleIntent · recommendation follow-up and product actions", () => {
  it("asks which product when there is no previous recommendation", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({});

    const result = await handleIntent(
      {
        type: "recommendation_followup",
        query: "more",
        action: "show_more_details",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "Which product from the previous list would you like more details on?",
    );
  });

  it("returns product details and focuses the recommendation", async () => {
    const { sessionState, contextStore } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id] },
    });
    const { executor } = makeExecutor({ get_product_details: testProduct });

    const result = await handleIntent(
      {
        type: "recommendation_followup",
        query: "more",
        action: "show_more_details",
        selectedIndex: 0,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.products).toEqual([testProduct]);
    expect(result.rankedProducts?.[0].reasonCodes).toContain(
      "previous_recommendation",
    );
    expect(sessionState.getContext().lastRecommendation?.focusedProductId).toBe(
      testProduct.id,
    );
    expect(contextStore.updateConversationContext).toHaveBeenCalled();
  });

  it("asks which product when a product action has nothing to act on", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({});

    const result = await handleIntent(
      { type: "product_action", query: "check", action: "check_stock" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "Which product from the previous list would you like me to open or check?",
    );
  });

  it("adds stock evidence for check_stock actions", async () => {
    const { sessionState } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id] },
    });
    const { executor } = makeExecutor({
      get_product_details: testProduct,
      check_stock: {
        stockStatus: "in_stock",
        lastUpdated: new Date("2026-07-10T00:00:00.000Z"),
      },
    });

    const result = await handleIntent(
      {
        type: "product_action",
        query: "stock?",
        action: "check_stock",
        selectedIndex: 0,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(
      result.evidence?.some(
        (item) => item.source === "stock" && item.content.includes("in_stock"),
      ),
    ).toBe(true);
  });

  it("adds price evidence for check_price actions", async () => {
    const { sessionState } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id] },
    });
    const { executor } = makeExecutor({
      get_product_details: testProduct,
      check_price: {
        originalPrice: 25_000_000,
        salePrice: 22_990_000,
        lastUpdated: new Date("2026-07-10T00:00:00.000Z"),
      },
    });

    const result = await handleIntent(
      {
        type: "product_action",
        query: "price?",
        action: "check_price",
        selectedIndex: 0,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(
      result.evidence?.some(
        (item) => item.source === "price" && item.content.includes("22990000"),
      ),
    ).toBe(true);
  });

  it("skips price evidence when the price lookup returns null", async () => {
    const { sessionState } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id] },
    });
    const { executor } = makeExecutor({
      get_product_details: testProduct,
      check_price: null,
    });

    const result = await handleIntent(
      {
        type: "product_action",
        query: "price?",
        action: "check_price",
        selectedIndex: 0,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.evidence?.some((item) => item.source === "price")).toBe(
      false,
    );
  });

  it("reports when no promotions are active and lists them when they are", async () => {
    const { sessionState } = makeSessionState({
      lastRecommendation: { productIds: [testProduct.id] },
    });
    const { executor } = makeExecutor({
      get_product_details: testProduct,
      get_promotions: [testPromotion],
    });

    const result = await handleIntent(
      {
        type: "product_action",
        query: "promo?",
        action: "check_promotions",
        selectedIndex: 0,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(
      result.evidence?.some(
        (item) =>
          item.source === "promotions" &&
          item.content.includes(testPromotion.title),
      ),
    ).toBe(true);
  });
});

describe("handleIntent · visual product discovery", () => {
  const visualSignals = {
    categoryConfidence: "low" as const,
    visibleText: [],
    tokens: [],
    uncertaintyReasons: [],
  };
  const trace = {
    provider: "openai",
    attachmentId: "a1",
    confidence: "low" as const,
    matchedProductIds: [],
  };

  it("returns matched visual results and records the recommendation", async () => {
    const { sessionState, contextStore } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "matched",
        confidence: "high",
        rankedProducts: [
          {
            product: testProduct,
            score: 30,
            reasonCodes: ["model_match"],
            confidence: "high",
            mismatchReasons: [],
          },
        ],
        evidence: [{ source: "image", content: "seen" }],
        trace,
      },
    });

    const result = await handleIntent(
      { type: "visual_product_discovery", attachmentId: "a1" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.visualOutcome).toBe("matched");
    expect(result.products).toEqual([testProduct]);
    expect(sessionState.getContext().lastRecommendation?.productIds).toEqual([
      testProduct.id,
    ]);
    expect(contextStore.updateConversationContext).toHaveBeenCalled();
  });

  it("passes through visual clarification outcomes", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "clarification",
        question: "Which model is it?",
        options: ["A", "B"],
        evidence: [{ source: "image", content: "x" }],
        trace,
      },
    });

    const result = await handleIntent(
      { type: "visual_product_discovery", attachmentId: "a1" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification).toEqual({
      question: "Which model is it?",
      options: ["A", "B"],
    });
    expect(result.evidence).toEqual([{ source: "image", content: "x" }]);
  });

  it("collects more details when the visual outcome is a handoff", async () => {
    const { sessionState, contextStore } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "handoff",
        reason: "no_match",
        summary: "could not identify",
        evidence: [],
        trace,
      },
    });

    const result = await handleIntent(
      {
        type: "visual_product_discovery",
        attachmentId: "a1",
        category: "Laptop",
        priceMax: 20_000_000,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain(
      "share the product name, brand, or budget",
    );
    expect(sessionState.getContext().pending?.kind).toBe(
      "clarify_product_match",
    );
    expect(contextStore.updateConversationContext).toHaveBeenCalled();
  });

  it("asks the customer to describe the product when image analysis fails", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: new Error("vision down"),
    });

    const result = await handleIntent(
      { type: "visual_product_discovery", attachmentId: "a1" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toContain("describe the product");
  });

  it("asks for budget and use case on category fallback when qualification is incomplete", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "category_fallback",
        category: "Laptop",
        visualSignals,
        mergedSignals: { category: "Laptop", tokens: ["laptop"] },
        evidence: [],
        trace,
      },
    });

    const result = await handleIntent(
      { type: "visual_product_discovery", attachmentId: "a1", query: "laptop" },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "What is your budget and main use for this laptop?",
    );
    expect(sessionState.getContext().pending?.kind).toBe(
      "collect_budget_use_case",
    );
  });

  it("falls back to a use-case question when recommendation fails on category fallback", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "category_fallback",
        category: "Laptop",
        visualSignals,
        mergedSignals: { category: "Laptop", tokens: ["laptop"] },
        evidence: [],
        trace,
      },
      recommend_products: new Error("recommendation failed"),
    });

    const result = await handleIntent(
      {
        type: "visual_product_discovery",
        attachmentId: "a1",
        query: "laptop duoi 20 trieu",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "What is your main use for this laptop?",
    );
  });

  it("records a failure and asks a no-match question when category fallback finds nothing", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      find_products_from_image: {
        outcome: "category_fallback",
        category: "Laptop",
        visualSignals,
        mergedSignals: { category: "Laptop", tokens: ["laptop"] },
        evidence: [],
        trace,
      },
      recommend_products: [],
    });

    const result = await handleIntent(
      {
        type: "visual_product_discovery",
        attachmentId: "a1",
        query: "laptop duoi 20 trieu",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "Please share your main use or preferred brand for this laptop.",
    );
    expect(sessionState.getContext().failureCount).toBe(1);
  });
});

describe("handleIntent · product discovery and comparison", () => {
  it("asks for budget and use case when qualification is incomplete", async () => {
    const { sessionState } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({});

    const result = await handleIntent(
      {
        type: "product_discovery",
        query: "laptop",
        category: "Laptop",
        needsBudgetAndUseCase: true,
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "What is your budget and main use for this laptop?",
    );
    expect(result.sessionPreferences?.category).toBe("Laptop");
    expect(boundExecute).not.toHaveBeenCalled();
    expect(sessionState.getContext().pending?.kind).toBe(
      "collect_budget_use_case",
    );
  });

  it("uses directed missing fields to drive the qualification question", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({});
    const intent = {
      type: "product_discovery",
      query: "laptop",
      category: "Laptop",
      priceMax: 20_000_000,
    } as const;

    const result = await handleIntent(intent, "session-1", executor, {
      sessionState,
      directedTurn: directedTurn(intent, ["useCase"]),
    });

    expect(result.clarification?.question).toBe(
      "What is your main use for this laptop?",
    );
    expect(sessionState.getContext().pending?.kind).toBe(
      "collect_budget_use_case",
    );
  });

  it("falls back to a qualification question when product search fails", async () => {
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      recommend_products: new Error("search down"),
    });

    const result = await handleIntent(
      {
        type: "product_discovery",
        query: "laptop",
        category: "Laptop",
        priceMax: 20_000_000,
        useCase: "gaming",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "What is your budget and main use for this laptop?",
    );
    expect(result.sessionPreferences?.category).toBe("Laptop");
  });

  it("records a failure, emits a handoff event, and asks a no-match question when nothing matches", async () => {
    const { sessionState } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({
      recommend_products: [],
      record_event: {},
    });

    const result = await handleIntent(
      {
        type: "product_discovery",
        query: "laptop",
        category: "Laptop",
        priceMax: 20_000_000,
        useCase: "gaming",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.clarification?.question).toBe(
      "I could not find a strong match. Do you prefer a brand for this laptop?",
    );
    expect(sessionState.getContext().failureCount).toBe(1);
    expect(boundExecute).toHaveBeenCalledWith(
      "record_event",
      expect.objectContaining({
        eventType: "handoff",
        metadata: expect.objectContaining({ reason: "no_product_data" }),
      }),
    );
  });

  it("returns ranked products and records a chat_start event on success", async () => {
    const { sessionState, contextStore } = makeSessionState();
    const { executor, boundExecute } = makeExecutor({
      recommend_products: [rankedLaptop],
      rag_knowledge_search: [],
      record_event: {},
    });

    const result = await handleIntent(
      {
        type: "product_discovery",
        query: "laptop",
        category: "Laptop",
        priceMax: 20_000_000,
        useCase: "gaming",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.products).toEqual([testProduct]);
    expect(result.rankedProducts).toEqual([rankedLaptop]);
    expect(result.sessionPreferences?.category).toBe("Laptop");
    expect(sessionState.getContext().lastRecommendation?.productIds).toEqual([
      testProduct.id,
    ]);
    expect(boundExecute).toHaveBeenCalledWith(
      "record_event",
      expect.objectContaining({ eventType: "chat_start" }),
    );
    expect(contextStore.updateConversationContext).toHaveBeenCalled();
  });

  it("builds preferences from the intent alone when no session state is available", async () => {
    const { executor } = makeExecutor({
      recommend_products: [rankedLaptop],
      rag_knowledge_search: [],
      record_event: {},
    });

    const result = await handleIntent(
      {
        type: "product_discovery",
        query: "laptop",
        category: "Laptop",
        priceMax: 20_000_000,
        useCase: "gaming",
      },
      "session-1",
      executor,
    );

    expect(result.products).toEqual([testProduct]);
    expect(result.sessionPreferences).toMatchObject({
      category: "Laptop",
      budgetMax: 20_000_000,
      useCase: "gaming",
    });
  });

  it("returns up to four products for comparisons", async () => {
    const many = [0, 1, 2, 3, 4].map((index) => ({
      product: { ...testProduct, id: `p${index}` },
      score: 50 - index,
      reasonCodes: ["budget_fit"],
    }));
    const { sessionState } = makeSessionState();
    const { executor } = makeExecutor({
      recommend_products: many,
      rag_knowledge_search: [],
      record_event: {},
    });

    const result = await handleIntent(
      {
        type: "comparison",
        query: "compare laptops",
        category: "Laptop",
        priceMax: 30_000_000,
        useCase: "gaming",
      },
      "session-1",
      executor,
      { sessionState },
    );

    expect(result.products).toHaveLength(4);
  });

  it("infers a monitor use case from the message size when none is set", async () => {
    const { sessionState } = makeSessionState({
      preferences: { category: "monitor" },
    });
    const { executor, boundExecute } = makeExecutor({
      recommend_products: [rankedLaptop],
      rag_knowledge_search: [],
      record_event: {},
    });

    await handleIntent(
      {
        type: "product_discovery",
        query: "27 inch",
        category: "monitor",
        priceMax: 7_000_000,
      },
      "session-1",
      executor,
      { sessionState, rawMessage: "I want a 27 inch screen" },
    );

    expect(boundExecute).toHaveBeenCalledWith(
      "recommend_products",
      expect.objectContaining({ useCase: "27 inch monitor" }),
    );
  });
});

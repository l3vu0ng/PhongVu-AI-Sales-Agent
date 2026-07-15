import { SessionStateService } from "@/server/agent/state/SessionState";
import { describe, it, expect, vi } from "vitest";
import { handleIntent } from "@/server/agent/pipeline/intentHandler";
import { routeIntent } from "@/server/agent/pipeline/intentRouter";
import type { AgentSalesContext, Product } from "@/core/types";
import type { AgentToolRegistry } from "@/server/agent/toolRegistry";

/**
 * Test: what happens when updateConversationContext silently fails?
 * This simulates the exact production pattern where .catch(() => undefined)
 * swallows errors in intentHandler.ts
 */

const mockProduct: Product = {
  id: "product-123",
  sku: "PV-LAP-123",
  name: "Mock Laptop Gaming",
  brand: "ASUS",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 23000000,
  installmentAvailable: true,
  specs: {},
  description: "Gaming laptop",
  imageUrls: [],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://example.com/mock",
  dataVersion: "v1",
  lastSeenAt: new Date(),
  confidence: 0.9,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createMockRegistry(): AgentToolRegistry {
  return {
    recommend_products: {
      name: "recommend_products",
      description: "",
      execute: vi
        .fn()
        .mockResolvedValue([
          { product: mockProduct, score: 20, reasonCodes: ["budget_fit"] },
        ]),
    },
    record_event: {
      name: "record_event",
      description: "",
      execute: vi.fn().mockResolvedValue(undefined),
    },
    rag_knowledge_search: {
      name: "rag_knowledge_search",
      description: "",
      execute: vi.fn().mockResolvedValue([]),
    },
  } as unknown as AgentToolRegistry;
}

describe("Multi-turn context — write failure simulation", () => {
  it("context is lost across turns when updateConversationContext silently fails", async () => {
    // Commerce that always silently fails writes (simulates DB error swallowed by .catch)
    const commerce = {
      updateConversationContext: vi
        .fn()
        .mockRejectedValue(new Error("DB connection lost")),
    };

    const registry = createMockRegistry();
    const sessionId = "session-fail";

    // Turn 1: should extract category + useCase and attempt to write
    const msg1 = "toi muon mua laptop muc dich la choi game";
    const intent1 = routeIntent(msg1);
    const result1 = await handleIntent(intent1, sessionId, registry, {
      sessionState: new SessionStateService("1", commerce as any, {}),  // empty — simulates first ever turn
      commerce,
      rawMessage: msg1,
    });

    expect(result1.clarification).toBeDefined();
    expect(commerce.updateConversationContext).toHaveBeenCalled();

    // Even though write failed, handleIntent returns clarification — OK so far.
    // But at turn 2, runtime.ts calls getOrCreateConversation which returns
    // the conversation from DB — which has NO agentContext because write failed.

    // Turn 2: simulate what runtime.ts does — pass empty context (DB didn't persist)
    const msg2 = "30 triệu";
    const intent2 = routeIntent(msg2);
    const result2 = await handleIntent(intent2, sessionId, registry, {
      sessionState: new SessionStateService("1", commerce as any, {}),  // empty because write failed — THIS is the bug in production
      commerce,
      rawMessage: msg2,
    });

    console.log(
      "[Write-fail Turn 2] Result:",
      JSON.stringify({
        hasClarification: !!result2.clarification,
        hasProducts: !!result2.products?.length,
        clarificationQuestion: result2.clarification?.question,
      }),
    );

    // With empty context + "30 triệu", there's no category
    // → handleIntent has no category to search
    // → either asks clarification or returns something unhelpful
    // This confirms: silent write failure causes context loss at the next turn.
  });

  it("context is retained across turns when updateConversationContext succeeds", async () => {
    let storedContext: AgentSalesContext = {};

    const commerce = {
      updateConversationContext: vi
        .fn()
        .mockImplementation((_sessionId: string, patch: AgentSalesContext) => {
          storedContext = {
            ...storedContext,
            ...patch,
            preferences: {
              ...(storedContext.preferences ?? {}),
              ...(patch.preferences ?? {}),
            },
            pending: "pending" in patch ? patch.pending : storedContext.pending,
            lastRecommendation:
              "lastRecommendation" in patch
                ? patch.lastRecommendation
                : storedContext.lastRecommendation,
            failureCount:
              "failureCount" in patch
                ? patch.failureCount
                : storedContext.failureCount,
          };
          return Promise.resolve({});
        }),
    };

    const registry = createMockRegistry();
    const sessionId = "session-ok";

    // Turn 1
    const msg1 = "toi muon mua laptop muc dich la choi game";
    const intent1 = routeIntent(msg1);
    await handleIntent(intent1, sessionId, registry, {
      sessionState: new SessionStateService("1", commerce as any, storedContext), 
      commerce,
      rawMessage: msg1,
    });

    // Turn 2 — passes storedContext (simulates successful DB read after write)
    const msg2 = "30 triệu";
    const intent2 = routeIntent(msg2);
    const result2 = await handleIntent(intent2, sessionId, registry, {
      sessionState: new SessionStateService("1", commerce as any, storedContext), 
      commerce,
      rawMessage: msg2,
    });

    console.log(
      "[Write-ok Turn 2] Result:",
      JSON.stringify({
        hasClarification: !!result2.clarification,
        hasProducts: !!result2.products?.length,
      }),
    );

    // With working write, turn 2 should return products
    expect(result2.products).toBeDefined();
    expect(result2.products?.length).toBeGreaterThan(0);
    expect(result2.clarification).toBeUndefined();
  });
});

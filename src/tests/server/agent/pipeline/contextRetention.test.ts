import { SessionStateService } from "@/server/agent/state/SessionState";
import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { handleIntent } from "@/server/agent/pipeline/intentHandler";
import { createBoundToolExecutor } from "@/server/agent/boundToolExecutor";
import { routeIntent } from "@/server/agent/pipeline/intentRouter";
import type { AgentSalesContext, Product } from "@/core/types";
import type { AgentToolRegistry } from "@/server/agent/toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";

/**
 * Diagnostic test: reproduces the exact multi-turn context loss from user trace.
 *
 * Trace:
 *   Turn 1: "toi muon mua laptop muc dich la choi game" → asks budget ✅
 *   Turn 2: "30 triệu" → loses category+useCase, asks again ❌
 *   Turn 3: "chơi game" → still asks again ❌
 *
 * Goal: determine if bug is in write path, read path, or merge logic.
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
      inputSchema: z.any(),
      riskLevel: "read",
      allowedRoles: ["customer"],
      requiresApproval: false,
      execute: vi
        .fn()
        .mockResolvedValue([
          { product: mockProduct, score: 20, reasonCodes: ["budget_fit"] },
        ]),
    },
    record_event: {
      name: "record_event",
      description: "",
      inputSchema: z.any(),
      riskLevel: "read",
      allowedRoles: ["customer"],
      requiresApproval: false,
      execute: vi.fn().mockResolvedValue(undefined),
    },
    rag_knowledge_search: {
      name: "rag_knowledge_search",
      description: "",
      inputSchema: z.any(),
      riskLevel: "read",
      allowedRoles: ["customer"],
      requiresApproval: false,
      execute: vi.fn().mockResolvedValue([]),
    },
  } as unknown as AgentToolRegistry;
}

describe("Multi-turn context retention — diagnostic", () => {
  it("reproduces the 3-turn context loss from user trace", async () => {
    // Simulates what `updateConversationContext` persists across turns.
    // In production this is Supabase; here we track it in-memory to isolate
    // whether the bug is in intentHandler/merge logic vs DB write/read.
    let storedContext: AgentSalesContext = {};

    const commerce = {
      updateConversationContext: vi
        .fn()
        .mockImplementation((_sessionId: string, patch: AgentSalesContext) => {
          // Simulate mergeAgentSalesContext from adapter.ts (lines 287-306)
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
    const sessionId = "session-diag";

    // ── Turn 1: "toi muon mua laptop muc dich la choi game" ──
    const msg1 = "toi muon mua laptop muc dich la choi game";
    const intent1 = routeIntent(msg1);

    console.log("[Turn 1] Intent:", JSON.stringify(intent1, null, 2));

    const result1 = await handleIntent(
      intent1,
      sessionId,
      createBoundToolExecutor({
        registry,
        context: { sessionId: String(sessionId), roles: ["customer"] },
      }),
      {
        sessionState: new SessionStateService(
          "1",
          commerce as unknown as Pick<
            CommerceAdapter,
            "updateConversationContext"
          >,
          storedContext,
        ), // empty at start
        commerce,
        rawMessage: msg1,
      },
    );

    console.log(
      "[Turn 1] Result:",
      JSON.stringify({
        hasClarification: !!result1.clarification,
        hasProducts: !!result1.products?.length,
        clarificationQuestion: result1.clarification?.question,
      }),
    );
    console.log(
      "[Turn 1] Stored context after:",
      JSON.stringify(storedContext, null, 2),
    );

    // Verify turn 1 extracted category + useCase correctly
    expect(intent1.type).toBe("product_discovery");
    if (intent1.type === "product_discovery") {
      expect(intent1.category).toBe("Laptop");
      expect(intent1.useCase).toContain("gaming");
    }

    // ── Turn 2: "30 triệu" ──
    const msg2 = "30 triệu";
    const intent2 = routeIntent(msg2);

    console.log("\n[Turn 2] Intent:", JSON.stringify(intent2, null, 2));
    console.log(
      "[Turn 2] Context passed in:",
      JSON.stringify(storedContext, null, 2),
    );

    const result2 = await handleIntent(
      intent2,
      sessionId,
      createBoundToolExecutor({
        registry,
        context: { sessionId: String(sessionId), roles: ["customer"] },
      }),
      {
        sessionState: new SessionStateService(
          "1",
          commerce as unknown as Pick<
            CommerceAdapter,
            "updateConversationContext"
          >,
          storedContext,
        ), // should contain category=Laptop, useCase=gaming from turn 1
        commerce,
        rawMessage: msg2,
      },
    );

    console.log(
      "[Turn 2] Result:",
      JSON.stringify({
        hasClarification: !!result2.clarification,
        hasProducts: !!result2.products?.length,
        clarificationQuestion: result2.clarification?.question,
      }),
    );
    console.log(
      "[Turn 2] Stored context after:",
      JSON.stringify(storedContext, null, 2),
    );

    // KEY DIAGNOSTIC: After turn 2, should we get products or clarification?
    // If context retention works: category=Laptop + useCase=gaming + budget=30M → search products
    // If context is lost: no category → clarification loop

    // ── Turn 3: "chơi game" ──
    const msg3 = "chơi game";
    const intent3 = routeIntent(msg3);

    console.log("\n[Turn 3] Intent:", JSON.stringify(intent3, null, 2));
    console.log(
      "[Turn 3] Context passed in:",
      JSON.stringify(storedContext, null, 2),
    );

    const result3 = await handleIntent(
      intent3,
      sessionId,
      createBoundToolExecutor({
        registry,
        context: { sessionId: String(sessionId), roles: ["customer"] },
      }),
      {
        sessionState: new SessionStateService(
          "1",
          commerce as unknown as Pick<
            CommerceAdapter,
            "updateConversationContext"
          >,
          storedContext,
        ),
        commerce,
        rawMessage: msg3,
      },
    );

    console.log(
      "[Turn 3] Result:",
      JSON.stringify({
        hasClarification: !!result3.clarification,
        hasProducts: !!result3.products?.length,
        clarificationQuestion: result3.clarification?.question,
      }),
    );
    console.log(
      "[Turn 3] Stored context after:",
      JSON.stringify(storedContext, null, 2),
    );

    // ── Assertions: what SHOULD happen ──
    // Turn 2 should have used stored category=Laptop + useCase=gaming + new budget=30M
    // to actually search and return products, NOT ask clarification again.
    // This assertion will FAIL if context retention is broken — that's the point.
    expect(result2.products).toBeDefined();
    expect(result2.products?.length).toBeGreaterThan(0);
    expect(result2.clarification).toBeUndefined();
  });
});

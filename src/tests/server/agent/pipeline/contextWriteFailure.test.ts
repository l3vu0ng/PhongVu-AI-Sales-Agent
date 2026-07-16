import { SessionStateService } from "@/server/agent/state/SessionState";
import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { handleIntent } from "@/server/agent/pipeline/intentHandler";
import { createBoundToolExecutor } from "@/server/agent/boundToolExecutor";
import { routeIntent } from "@/server/agent/pipeline/intentRouter";
import type { AgentSalesContext, Product } from "@/core/types";
import type { AgentToolRegistry } from "@/server/agent/toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";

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
    get_product_details: {
      name: "get_product_details",
      description: "",
      inputSchema: z.any(),
      riskLevel: "read",
      allowedRoles: ["customer"],
      requiresApproval: false,
      execute: vi.fn().mockResolvedValue(mockProduct),
    },
  } as unknown as AgentToolRegistry;
}

describe("Multi-turn context — write failure simulation", () => {
  it("read-only turn handles write failure gracefully (best effort)", async () => {
    // Commerce that always fails writes
    const commerce = {
      updateConversationContext: vi
        .fn()
        .mockRejectedValue(new Error("DB connection lost")),
    };

    const registry = createMockRegistry();
    const sessionId = "session-fail";

    const msg1 = "toi muon mua laptop muc dich la choi game";
    const intent1 = routeIntent(msg1);

    // Should NOT throw an error even though write fails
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
          {},
        ),
        commerce,
        rawMessage: msg1,
      },
    );

    expect(result1.clarification).toBeDefined();
    expect(commerce.updateConversationContext).toHaveBeenCalled();
  });

  it("state-changing turn (cart action proposal) fails closed on write failure (required)", async () => {
    // Commerce that fails writes
    const commerce = {
      updateConversationContext: vi
        .fn()
        .mockRejectedValue(new Error("DB context persistence failed")),
    };

    const registry = createMockRegistry();
    const sessionId = "session-fail-cart";

    const intent = {
      type: "cart_action" as const,
      action: "add_to_cart" as const,
      productId: "product-123",
      quantity: 1,
    };

    const sessionState = new SessionStateService(
      "1",
      commerce as unknown as Pick<CommerceAdapter, "updateConversationContext">,
      {},
    );

    // Proposing cart confirmation requires persisting the pending state, so it must throw (fail closed)
    await expect(
      handleIntent(
        intent,
        sessionId,
        createBoundToolExecutor({
          registry,
          context: { sessionId: String(sessionId), roles: ["customer"] },
        }),
        {
          sessionState,
          commerce,
          rawMessage: "mua san pham nay",
        },
      ),
    ).rejects.toThrow("DB context persistence failed");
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
    await handleIntent(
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
        ),
        commerce,
        rawMessage: msg1,
      },
    );

    // Turn 2 — passes storedContext (simulates successful DB read after write)
    const msg2 = "30 triệu";
    const intent2 = routeIntent(msg2);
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
        ),
        commerce,
        rawMessage: msg2,
      },
    );

    // With working write, turn 2 should return products
    expect(result2.products).toBeDefined();
    expect(result2.products?.length).toBeGreaterThan(0);
    expect(result2.clarification).toBeUndefined();
  });
});

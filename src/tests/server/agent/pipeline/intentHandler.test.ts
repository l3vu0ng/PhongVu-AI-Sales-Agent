import { SessionStateService } from "@/server/agent/state/SessionState";
import { describe, expect, it, vi } from "vitest";
import { handleIntent } from "@/server/agent/pipeline/intentHandler";
import { createBoundToolExecutor } from "@/server/agent/boundToolExecutor";
import { generateResponse } from "@/server/agent/pipeline/responseGenerator";
import type { Intent, ActionResult } from "@/server/agent/pipeline/types";
import type { Product } from "@/core/types";
import type { AgentToolRegistry } from "@/server/agent/toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import { z } from "zod";

const mockProduct: Product = {
  id: "product-123",
  sku: "PV-LAP-123",
  name: "Mock Laptop AI",
  brand: "MockBrand",
  category: "Laptop",
  priceOriginal: 20000000,
  priceSale: 18000000,
  installmentAvailable: true,
  specs: {},
  description: "Mock laptop",
  imageUrls: [],
  warrantyMonths: 12,
  stockStatus: "in_stock",
  sourceUrl: "https://example.com/mock",
  dataVersion: "v1",
  lastSeenAt: new Date(),
  confidence: 0.9,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("intentHandler & responseGenerator visual fallback pipeline", () => {
  it("routes category fallback into recommendation behavior and updates context", async () => {
    // 1. Setup mock tools
    const mockFindProductsFromImage = vi.fn().mockResolvedValue({
      outcome: "category_fallback",
      category: "Laptop",
      visualSignals: {
        category: "Laptop",
        categoryConfidence: "high",
        uncertaintyReasons: ["unclear_model"],
      },
      mergedSignals: {
        category: "Laptop",
        tokens: ["laptop"],
      },
      evidence: [],
      trace: {
        provider: "openai",
        attachmentId: "attach-123",
        confidence: "low",
        matchedProductIds: [],
      },
    });

    const mockRecommendProducts = vi
      .fn()
      .mockResolvedValue([
        { product: mockProduct, score: 20, reasonCodes: ["budget_fit"] },
      ]);

    const registry = {
      find_products_from_image: {
        name: "find_products_from_image",
        description: "",
        inputSchema: z.any(),
        riskLevel: "read",
        allowedRoles: ["customer"],
        requiresApproval: false,
        execute: mockFindProductsFromImage,
      },
      recommend_products: {
        name: "recommend_products",
        description: "",
        inputSchema: z.any(),
        riskLevel: "read",
        allowedRoles: ["customer"],
        requiresApproval: false,
        execute: mockRecommendProducts,
      },
      record_event: {
        name: "record_event",
        description: "",
        inputSchema: z.any(),
        riskLevel: "read",
        allowedRoles: ["customer"],
        requiresApproval: false,
        execute: vi.fn(),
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

    const commerce = {
      updateConversationContext: vi.fn().mockResolvedValue({}),
    };

    const intent: Intent = {
      type: "visual_product_discovery",
      attachmentId: "attach-123",
      query: "laptop hoc AI duoi 25 trieu",
    };

    // Execute handleIntent with fallback outcome
    const result = await handleIntent(
      intent,
      "session-123",
      createBoundToolExecutor({
        registry,
        context: { sessionId: String("session-123"), roles: ["customer"] },
      }),
      {
        commerce,
        rawMessage: "laptop hoc AI duoi 25 trieu",
        sessionState: new SessionStateService(
          "session-123",
          commerce as unknown as Pick<
            CommerceAdapter,
            "updateConversationContext"
          >,
          {
            preferences: { language: "en" },
          },
        ),
      },
    );

    // It should have called recommend_products using the category and query criteria
    expect(mockRecommendProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        priceMax: 25000000,
        useCase: "study",
        query: expect.stringContaining("hoc AI"),
      }),
      expect.anything(),
    );

    // It updates context context with preferences (category = Laptop)
    expect(commerce.updateConversationContext).toHaveBeenCalledWith(
      "session-123",
      expect.objectContaining({
        preferences: expect.objectContaining({
          category: "Laptop",
          budgetMax: 25000000,
        }),
      }),
    );

    // The result should contain the recommended products and category fallback visualOutcome
    expect(result.products).toEqual([mockProduct]);
    expect(result.visualOutcome).toBe("category_fallback");
  });

  it("generates response with appropriate warning for category fallbacks", async () => {
    const llm = {
      chat: vi.fn().mockResolvedValue({
        content:
          "I cannot identify the exact model in the image, but it looks like a laptop. I recommend these laptop options for AI study under 25 million VND.",
        model: "gpt-4o-mini",
      }),
    };

    const intent: Intent = {
      type: "visual_product_discovery",
      attachmentId: "attach-123",
    };

    const result: ActionResult = {
      products: [mockProduct],
      rankedProducts: [
        { product: mockProduct, score: 20, reasonCodes: ["budget_fit"] },
      ],
      visualOutcome: "category_fallback",
      evidence: [],
    };

    const response = await generateResponse(
      intent,
      result,
      "session-123",
      llm,
      "laptop hoc AI duoi 25 trieu",
    );

    expect(response.message).toContain("cannot identify the exact model");
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
  });
});

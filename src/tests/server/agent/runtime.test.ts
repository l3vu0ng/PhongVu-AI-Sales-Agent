import { describe, expect, it, vi } from "vitest";
import type {
  AgentSalesContext,
  CartItem,
  LLMProviderClient,
  Product,
} from "@/core/types";
import { createAgentRuntime } from "@/server/agent/runtime";

const product: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-001",
  name: "Laptop AI Pro 14",
  brand: "PhongVu",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 22990000,
  installmentAvailable: true,
  specs: { cpu: "Core Ultra 7", ram: "32GB", storage: "1TB SSD" },
  description: "Laptop cho AI, lap trinh va do hoa nhe.",
  imageUrls: ["https://example.com/laptop.jpg"],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/p/pv-lap-001",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.98,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

function createCommerce(overrides = {}) {
  const conversationState = {
    id: "conversation-1",
    sessionId: "session-1",
    messages: [],
    agentContext: {} as AgentSalesContext,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  };

  return {
    searchProducts: vi.fn().mockResolvedValue([product]),
    getProductById: vi.fn().mockResolvedValue(product),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    getCartBySession: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn().mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      sessionId: "session-1",
      productId: product.id,
      quantity: 1,
      addedAt: new Date("2026-07-04T00:00:00.000Z"),
    } satisfies CartItem),
    recordEvent: vi.fn().mockResolvedValue(undefined),
    getOrCreateConversation: vi
      .fn()
      .mockImplementation(async (sessionId: string) => ({
        ...conversationState,
        sessionId,
      })),
    updateConversationContext: vi
      .fn()
      .mockImplementation(
        async (_sessionId: string, patch: AgentSalesContext) => {
          conversationState.agentContext = {
            ...conversationState.agentContext,
            ...patch,
            preferences: {
              ...(conversationState.agentContext.preferences ?? {}),
              ...(patch.preferences ?? {}),
            },
          };

          if ("pending" in patch) {
            conversationState.agentContext.pending = patch.pending;
          }
          if ("lastRecommendation" in patch) {
            conversationState.agentContext.lastRecommendation =
              patch.lastRecommendation;
          }
          if ("failureCount" in patch) {
            conversationState.agentContext.failureCount = patch.failureCount;
          }

          return {
            ...conversationState,
          };
        },
      ),
    addMessage: vi.fn().mockImplementation(async ({ message }) => ({
      ...conversationState,
      messages: [
        ...conversationState.messages,
        {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          ...message,
        },
      ],
    })),
    getConversationAttachment: vi.fn().mockResolvedValue({
      id: "attachment-1",
      sessionId: "session-1",
      conversationId: "conversation-1",
      storageBucket: "conversation-attachments",
      storagePath: "session-1/conversation-1/attachment-1.jpg",
      originalFileName: "asus-fa507nv-photo.jpg",
      contentType: "image/jpeg",
      byteSize: 128,
      status: "uploaded",
      expiresAt: new Date("2026-07-08T00:00:00.000Z"),
      createdAt: new Date("2026-07-07T00:00:00.000Z"),
      updatedAt: new Date("2026-07-07T00:00:00.000Z"),
    }),
    markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
    getConversationContext: vi
      .fn()
      .mockImplementation(async () => conversationState.agentContext),
    ...overrides,
  };
}

function createLlm(): LLMProviderClient {
  return {
    chat: vi.fn().mockResolvedValue({
      content:
        "Mau nay phu hub vi cau hinh manh, con hang va nam trong ngan sach.",
      model: "moonshot-v1-8k",
    }),
  };
}

describe("agent runtime", () => {
  it("handles greetings without calling Kimi or commerce tools", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "xin chao",
    });

    expect(response.message).toContain("budget");
    expect(response.payloads[0]).toMatchObject({ type: "message" });
    expect(llm.chat).not.toHaveBeenCalled();
    expect(commerce.searchProducts).not.toHaveBeenCalled();
  });

  it("searches products and returns grounded product cards for buying questions", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "Tu van laptop hoc AI duoi 25 trieu",
    });

    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        brand: undefined,
        query: undefined,
      }),
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product,
            reasonCodes: expect.arrayContaining(["budget_fit", "in_stock"]),
          }),
        ],
      }),
    );
    expect(response.evidence[0]).toMatchObject({
      source: "products",
      dataVersion: "supabase-v1",
    });
  });

  it("asks for clarification instead of exposing handoff for broad shopping intents", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([]),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "I want to buy a new laptop",
    });

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.message).toContain("budget");
  });

  it("persists session criteria and recommends products on the next turn", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const firstTurn = await runtime.chat({
      sessionId: "session-1",
      message: "I want to buy a new laptop",
    });
    expect(firstTurn.payloads[0]).toMatchObject({ type: "clarification" });

    const secondTurn = await runtime.chat({
      sessionId: "session-1",
      message: "Budget 20 million, coding and study",
    });

    expect(secondTurn.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
    expect(commerce.updateConversationContext).toHaveBeenCalled();
    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        query: undefined,
      }),
    );
  });

  it("does not ask for budget again when a complete English request has budget and use case", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "I want a laptop under 20 million VND for coding and study.",
    });

    expect(response.payloads[0]).not.toMatchObject({ type: "clarification" });
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        query: undefined,
      }),
    );
  });

  it("does not ask for budget or main use again when a complete request has no catalog match", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([]),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "I want a laptop under 20 million VND for coding and study.",
    });

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.message).not.toContain("budget and main use");
    expect(response.message).toContain("brand");
  });

  it("handles image-led product discovery and returns grounded product cards", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "Find this ASUS TUF A15",
      attachmentId: "attachment-1",
    });

    expect(commerce.getConversationAttachment).toHaveBeenCalledWith(
      "attachment-1",
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
  });

  it("asks for confirmation before add-to-cart and does not mutate cart in chat", async () => {
    const commerce = createCommerce();
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: `Them san pham ${product.id} vao gio hang`,
    });

    expect(response.payloads[0]).toMatchObject({
      type: "action_confirmation",
      action: { type: "add_to_cart", productId: product.id, quantity: 1 },
    });
    expect(commerce.addToCart).not.toHaveBeenCalled();
  });

  // --- EDGE CASES ---

  it("falls back to secondary LLM if primary LLM fails", async () => {
    const commerce = createCommerce();
    const primaryLlm = {
      chat: vi
        .fn()
        .mockRejectedValue(new Error("Primary LLM timeout or 500 error")),
    };
    const fallbackLlm = {
      chat: vi.fn().mockResolvedValue({
        content: "Fallback response from Kimi",
        model: "moonshot-v1-8k",
      }),
    };
    const runtime = createAgentRuntime({
      commerce,
      llm: primaryLlm,
      fallbackLlm,
    });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "Tu van laptop hoc AI duoi 25 trieu",
    });

    expect(primaryLlm.chat).toHaveBeenCalled();
    expect(fallbackLlm.chat).toHaveBeenCalled();
    expect(response.message).toContain("Fallback response");
  });

  it("handles empty or whitespace-only input safely", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "   \n  ",
    });

    // Intent router should probably classify empty as unknown or greeting
    expect(llm.chat).not.toHaveBeenCalled();
    expect(response.payloads[0].type).toBe("message");
  });

  it("handles tool execution failures safely without crashing", async () => {
    const commerce = createCommerce({
      searchProducts: vi
        .fn()
        .mockRejectedValue(new Error("Supabase connection error")),
    });
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      sessionId: "session-1",
      message: "Tim laptop sinh vien",
    });

    expect(response.payloads[0].type).toBe("clarification");
  });
});

import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/core/types";
import { createToolRegistry } from "@/server/agent/toolRegistry";
import { executeTool } from "@/server/agent/guardedToolExecutor";

const product: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-001",
  name: "Laptop AI Pro 14",
  brand: "PhongVu",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 22990000,
  installmentAvailable: true,
  specs: { cpu: "Core Ultra 7", ram: "32GB" },
  imageUrls: [],
  stockStatus: "in_stock",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.98,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

function commerce() {
  return {
    searchProducts: vi.fn().mockResolvedValue([product]),
    getProductById: vi.fn().mockResolvedValue(product),
    checkProductPrice: vi.fn().mockResolvedValue({
      originalPrice: product.priceOriginal,
      salePrice: product.priceSale,
      lastUpdated: product.lastSeenAt,
    }),
    checkProductStock: vi.fn().mockResolvedValue({
      stockStatus: product.stockStatus,
      lastUpdated: product.lastSeenAt,
    }),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn(),
    removeFromCart: vi.fn(),
    recordEvent: vi.fn().mockResolvedValue(undefined),
    getConversationAttachment: vi.fn().mockResolvedValue(null),
    markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
  };
}

describe("internal agent tool registry", () => {
  it("registers all chat-facing internal tools without exposing them as public APIs", () => {
    const registry = createToolRegistry({ commerce: commerce() });

    expect(Object.keys(registry).sort()).toEqual([
      "add_to_cart",
      "browse_and_extract",
      "check_price",
      "check_stock",
      "compare_products",
      "find_products_from_image",
      "get_product_details",
      "get_promotions",
      "handoff_to_human",
      "rag_knowledge_search",
      "recommend_products",
      "record_event",
      "remove_from_cart",
      "scrape_competitor_prices",
      "search_products",
    ]);
  });

  it("registers browse_and_extract as a governed read-only tool", async () => {
    const registry = createToolRegistry({ commerce: commerce() });
    const tool = registry.browse_and_extract;

    expect(tool.riskLevel).toBe("read");
    expect(tool.requiresApproval).toBe(false);
    expect(tool.allowedRoles).toEqual(["customer", "agent", "admin"]);

    await expect(
      executeTool(
        registry,
        "browse_and_extract",
        {
          url: "not-a-url",
          goal: "",
        },
        { context: { sessionId: "s1", roles: ["customer"] } },
      ),
    ).rejects.toThrow("Invalid arguments");
  });

  it("executes product search and returns real commerce data", async () => {
    const data = commerce();
    const registry = createToolRegistry({ commerce: data });

    const result = await executeTool(
      registry,
      "search_products",
      {
        query: "laptop AI",
        priceMax: 25000000,
      },
      { context: { sessionId: "s1", roles: ["customer"] } },
    );

    expect(data.searchProducts).toHaveBeenCalledWith({
      query: "laptop AI",
      priceMax: 25000000,
    });
    expect(result).toEqual([product]);
  });

  it("blocks add_to_cart unless the guarded executor receives explicit confirmation", async () => {
    const data = commerce();
    const registry = createToolRegistry({ commerce: data });

    await expect(
      executeTool(
        registry,
        "add_to_cart",
        {
          sessionId: "session-1",
          productId: product.id,
          quantity: 1,
        },
        { context: { sessionId: "s1", roles: ["customer"] } },
      ),
    ).rejects.toThrow("requires explicit confirmation");

    expect(data.addToCart).not.toHaveBeenCalled();
  });

  it("blocks remove_from_cart unless the guarded executor receives explicit confirmation", async () => {
    const data = commerce();
    const registry = createToolRegistry({ commerce: data });

    await expect(
      executeTool(
        registry,
        "remove_from_cart",
        {
          sessionId: "session-1",
          productId: product.id,
        },
        { context: { sessionId: "s1", roles: ["customer"] } },
      ),
    ).rejects.toThrow("requires explicit confirmation");

    expect(data.removeFromCart).not.toHaveBeenCalled();
  });
});

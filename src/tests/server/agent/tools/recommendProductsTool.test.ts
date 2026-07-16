import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/core/types";
import { createRecommendProductsTool } from "@/server/agent/tools/recommendProductsTool";
import type { RankedProduct } from "@/server/recommendation/reranker";

const product: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-001",
  name: "ASUS AI Laptop",
  brand: "ASUS",
  category: "Laptop",
  priceOriginal: 30_000_000,
  priceSale: 24_000_000,
  installmentAvailable: true,
  specs: { ram: "32GB", storage: "1TB SSD", gpu: "RTX 4060 8GB" },
  description: "Laptop for local AI and web development.",
  imageUrls: [],
  stockStatus: "in_stock",
  dataVersion: "test",
  lastSeenAt: new Date("2026-07-11T00:00:00.000Z"),
  confidence: 0.95,
  createdAt: new Date("2026-07-11T00:00:00.000Z"),
  updatedAt: new Date("2026-07-11T00:00:00.000Z"),
};

describe("recommend_products tool", () => {
  it("preserves the recall query even when category and brand filters exist", async () => {
    const commerce = {
      searchProducts: vi.fn().mockResolvedValue([product]),
    };
    const tool = createRecommendProductsTool({ commerce });

    await tool.execute(
      {
        query: "laptop train model local ai",
        category: "Laptop",
        preferredBrands: ["ASUS"],
        priceMax: 25_000_000,
      },
      { sessionId: "1", roles: [] },
    );

    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        query: "laptop train model local ai",
        category: "Laptop",
        brand: "ASUS",
        priceMax: 25_000_000,
      }),
    );
  });

  it("passes structured criteria through to ranking reason codes", async () => {
    const commerce = {
      searchProducts: vi.fn().mockResolvedValue([product]),
    };
    const tool = createRecommendProductsTool({ commerce });

    const result = (await tool.execute(
      {
        query: "laptop train model local ai",
        category: "Laptop",
        priceMax: 25_000_000,
        criteria: {
          rawQuery: "laptop train model local ai",
          normalizedQuery: "laptop train model local ai",
          category: "Laptop",
          useCases: ["ai_local"],
          preferredBrands: [],
          rejectedBrands: [],
          ramMinGb: 32,
          storageMinGb: 1000,
          dedicatedGpuPreferred: true,
          gpuVramMinGb: 8,
          excludedFeatures: [],
          softKeywords: [],
          matchedRuleIds: [],
        },
      },
      { sessionId: "1", roles: [] },
    )) as RankedProduct[];

    expect(result[0].reasonCodes).toEqual(
      expect.arrayContaining(["ram_fit", "storage_fit", "gpu_fit", "vram_fit"]),
    );
  });

  it("falls back to structured filters when the full recall query is too restrictive", async () => {
    const commerce = {
      searchProducts: vi
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([product]),
    };
    const tool = createRecommendProductsTool({ commerce });

    const result = (await tool.execute(
      {
        query:
          "Laptop web_development not Apple Khong lay MacBook, uu tien ASUS, dung de code web duoi 25 trieu",
        category: "Laptop",
        preferredBrands: ["ASUS"],
        rejectedBrands: ["Apple"],
        priceMax: 25_000_000,
      },
      { sessionId: "1", roles: [] },
    )) as RankedProduct[];

    expect(commerce.searchProducts).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        query: expect.stringContaining("Khong lay MacBook"),
        category: "Laptop",
        brand: "ASUS",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        query: undefined,
        category: "Laptop",
        brand: "ASUS",
      }),
    );
    expect(result[0].product).toEqual(product);
  });
});

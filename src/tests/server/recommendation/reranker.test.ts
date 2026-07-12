import { describe, expect, it } from "vitest";
import type { Product } from "@/core/types";
import { rankProducts } from "@/server/recommendation/reranker";

const baseProduct: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "SKU-1",
  name: "Laptop Pro Coding",
  brand: "ASUS",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 21000000,
  installmentAvailable: true,
  specs: { ram: "16GB", storage: "512GB SSD" },
  description: "Great for coding and study.",
  imageUrls: [],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://example.com/p1",
  dataVersion: "test",
  lastSeenAt: new Date("2026-07-08T00:00:00.000Z"),
  confidence: 0.9,
  createdAt: new Date("2026-07-08T00:00:00.000Z"),
  updatedAt: new Date("2026-07-08T00:00:00.000Z"),
};

describe("rankProducts", () => {
  it("prioritizes use-case and brand fit ahead of generic matches", () => {
    const results = rankProducts(
      [
        baseProduct,
        {
          ...baseProduct,
          id: "22222222-2222-4222-8222-222222222222",
          brand: "Dell",
          name: "Office Laptop",
          description: "General office laptop.",
          confidence: 0.99,
        },
      ],
      {
        category: "Laptop",
        preferredBrands: ["ASUS"],
        useCase: "coding",
        priceMax: 22000000,
      },
    );

    expect(results[0].product.brand).toBe("ASUS");
    expect(results[0].reasonCodes).toEqual(
      expect.arrayContaining([
        "use_case_fit",
        "brand_preference",
        "budget_fit",
      ]),
    );
  });

  it("marks products over budget instead of dropping them entirely", () => {
    const results = rankProducts([baseProduct], {
      category: "Laptop",
      priceMax: 20000000,
      useCase: "coding",
    });

    expect(results[0].reasonCodes).toContain("over_budget");
    expect(results[0].reasonCodes).not.toContain("budget_fit");
  });

  it("uses structured criteria to prefer AI-local hardware and penalize rejected brands", () => {
    const appleBasic: Product = {
      ...baseProduct,
      id: "22222222-2222-4222-8222-222222222222",
      name: "MacBook Air Basic",
      brand: "Apple",
      specs: { ram: "16GB", storage: "512GB SSD", gpu: "Integrated" },
      description: "Thin laptop for study.",
      priceSale: 24000000,
    };
    const asusAi: Product = {
      ...baseProduct,
      id: "33333333-3333-4333-8333-333333333333",
      name: "ASUS AI RTX Laptop",
      brand: "ASUS",
      specs: { ram: "32GB", storage: "1TB SSD", gpu: "RTX 4060 8GB" },
      description: "Great for local AI training and CUDA workloads.",
      priceSale: 24000000,
    };

    const results = rankProducts([appleBasic, asusAi], {
      category: "Laptop",
      priceMax: 25000000,
      criteria: {
        rawQuery: "laptop train model local ai khong lay macbook",
        normalizedQuery: "laptop train model local ai khong lay macbook",
        category: "Laptop",
        useCases: ["ai_local"],
        preferredBrands: [],
        rejectedBrands: ["Apple"],
        ramMinGb: 32,
        storageMinGb: 1000,
        dedicatedGpuPreferred: true,
        gpuVramMinGb: 8,
        excludedFeatures: [],
        softKeywords: [],
        matchedRuleIds: [],
      },
    });

    expect(results[0].product.brand).toBe("ASUS");
    expect(results[0].reasonCodes).toEqual(
      expect.arrayContaining(["ram_fit", "storage_fit", "gpu_fit", "vram_fit"]),
    );
    expect(
      results.find((item) => item.product.brand === "Apple")?.reasonCodes,
    ).toContain("brand_rejected_penalty");
  });
});

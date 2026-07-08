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
});

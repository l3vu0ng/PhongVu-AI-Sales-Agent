import { describe, expect, it, vi } from "vitest";
import {
  buildRecallQueries,
  recallCatalogMatches,
  scoreVisualMatches,
} from "@/server/agent/image-search/catalogRecall";
import type { ExtractedProductSignals } from "@/server/agent/image-search/types";
import { testMonitor, testProduct } from "@/tests/fixtures/products";

describe("buildRecallQueries", () => {
  it("combines model code, query, brand/category, and top tokens", () => {
    const queries = buildRecallQueries({
      query: "  laptop ai  ",
      signals: {
        modelCode: "FA507NV",
        brand: "ASUS",
        category: "Laptop",
        tokens: ["asus", "tuf", "gaming", "16gb", "1tb"],
      },
    });

    expect(queries).toEqual([
      "FA507NV",
      "laptop ai",
      "ASUS Laptop",
      "asus tuf gaming 16gb",
    ]);
  });

  it("returns an empty list when there are no usable signals", () => {
    expect(buildRecallQueries({ signals: { tokens: [] } })).toEqual([]);
  });

  it("dedupes queries that appear more than once", () => {
    expect(
      buildRecallQueries({
        query: "FA507NV",
        signals: { modelCode: "FA507NV", tokens: [] },
      }),
    ).toEqual(["FA507NV"]);
  });
});

describe("scoreVisualMatches", () => {
  it("rewards matching model, brand, category, tokens, budget, and stock", () => {
    const signals: ExtractedProductSignals = {
      modelCode: "pro 14",
      brand: "PhongVu",
      category: "Laptop",
      tokens: ["laptop", "ai"],
    };

    const [match] = scoreVisualMatches({ products: [testProduct], signals });

    expect(match.reasonCodes).toEqual(
      expect.arrayContaining([
        "model_match",
        "brand_match",
        "category_match",
        "token_overlap",
        "budget_fit",
        "in_stock",
      ]),
    );
    expect(match.mismatchReasons).toEqual([]);
    expect(match.confidence).toBe("high");
  });

  it("records a brand mismatch instead of a brand match", () => {
    const [match] = scoreVisualMatches({
      products: [testProduct],
      signals: { brand: "ASUS", tokens: [] },
    });

    expect(match.reasonCodes).not.toContain("brand_match");
    expect(match.mismatchReasons).toContain("brand_mismatch");
    expect(match.confidence).toBe("medium");
  });

  it("flags products that are over budget", () => {
    const [match] = scoreVisualMatches({
      products: [testProduct],
      signals: { tokens: [] },
      priceMax: 10_000_000,
    });

    expect(match.reasonCodes).not.toContain("budget_fit");
    expect(match.mismatchReasons).toContain("over_budget");
  });

  it("treats a model match as high confidence even with a low raw score", () => {
    const [match] = scoreVisualMatches({
      products: [testProduct],
      signals: { modelCode: "pro 14", tokens: [] },
      priceMax: 10_000_000,
    });

    expect(match.reasonCodes).toContain("model_match");
    expect(match.confidence).toBe("high");
  });

  it("marks weak matches as medium confidence", () => {
    const [match] = scoreVisualMatches({
      products: [testProduct],
      signals: { category: "Laptop", tokens: [] },
    });

    expect(match.reasonCodes).toContain("category_match");
    expect(match.confidence).toBe("medium");
  });

  it("sorts matches by descending score", () => {
    const result = scoreVisualMatches({
      products: [testMonitor, testProduct],
      signals: { category: "Laptop", tokens: [] },
    });

    expect(result.map((item) => item.product.id)).toEqual([
      testProduct.id,
      testMonitor.id,
    ]);
  });
});

describe("recallCatalogMatches", () => {
  it("queries once per recall query and dedupes products across result sets", async () => {
    const searchProducts = vi
      .fn()
      .mockResolvedValueOnce([testProduct])
      .mockResolvedValue([testProduct, null]);

    const result = await recallCatalogMatches({
      searchProducts,
      query: "laptop ai",
      priceMax: 30_000_000,
      signals: { modelCode: "pro 14", category: "Laptop", tokens: ["laptop"] },
    });

    expect(searchProducts).toHaveBeenCalledTimes(4);
    expect(searchProducts).toHaveBeenNthCalledWith(1, {
      query: "pro 14",
      category: "Laptop",
      priceMax: 30_000_000,
    });
    expect(result).toHaveLength(1);
    expect(result[0].product.id).toBe(testProduct.id);
    expect(result[0].confidence).toBe("high");
  });
});

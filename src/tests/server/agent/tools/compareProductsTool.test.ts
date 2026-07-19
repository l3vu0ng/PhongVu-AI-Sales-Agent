import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/core/types";
import { createCompareProductsTool } from "@/server/agent/tools/compareProductsTool";
import { testMonitor, testProduct } from "@/tests/fixtures/products";

const context = { sessionId: "session-1", roles: [] };

describe("compare_products tool", () => {
  it("fetches products by id and drops entries that cannot be found", async () => {
    const commerce = {
      getProductById: vi.fn().mockImplementation((id: string) => {
        if (id === testProduct.id) return Promise.resolve(testProduct);
        if (id === testMonitor.id) return Promise.resolve(testMonitor);
        return Promise.resolve(null);
      }),
      searchProducts: vi.fn(),
    };
    const tool = createCompareProductsTool({ commerce });

    const result = await tool.execute(
      { productIds: [testProduct.id, "missing-id", testMonitor.id] },
      context,
    );

    expect(commerce.getProductById).toHaveBeenCalledTimes(3);
    expect(commerce.searchProducts).not.toHaveBeenCalled();
    expect(result).toEqual([testProduct, testMonitor]);
  });

  it("compares at most four products when more than four ids are provided", async () => {
    const commerce = {
      getProductById: vi.fn().mockResolvedValue(testProduct),
      searchProducts: vi.fn(),
    };
    const tool = createCompareProductsTool({ commerce });

    await tool.execute(
      { productIds: ["a", "b", "c", "d", "e", "f"] },
      context,
    );

    expect(commerce.getProductById).toHaveBeenCalledTimes(4);
    expect(commerce.getProductById).toHaveBeenLastCalledWith("d");
  });

  it("falls back to search when no product ids are provided", async () => {
    const commerce = {
      getProductById: vi.fn(),
      searchProducts: vi.fn().mockResolvedValue([testProduct, testMonitor]),
    };
    const tool = createCompareProductsTool({ commerce });

    const result = await tool.execute(
      { query: "gaming laptop", priceMax: 25_000_000 },
      context,
    );

    expect(commerce.getProductById).not.toHaveBeenCalled();
    expect(commerce.searchProducts).toHaveBeenCalledWith({
      query: "gaming laptop",
      priceMax: 25_000_000,
    });
    expect(result).toEqual([testProduct, testMonitor]);
  });

  it("treats an empty product id list as a search", async () => {
    const commerce = {
      getProductById: vi.fn(),
      searchProducts: vi.fn().mockResolvedValue([testProduct]),
    };
    const tool = createCompareProductsTool({ commerce });

    const result = await tool.execute(
      { productIds: [], query: "laptop" },
      context,
    );

    expect(commerce.getProductById).not.toHaveBeenCalled();
    expect(commerce.searchProducts).toHaveBeenCalledTimes(1);
    expect(result).toEqual([testProduct]);
  });

  it("limits search fallback results to four products", async () => {
    const commerce = {
      getProductById: vi.fn(),
      searchProducts: vi
        .fn()
        .mockResolvedValue([
          testProduct,
          testMonitor,
          testProduct,
          testMonitor,
          testProduct,
          testMonitor,
        ]),
    };
    const tool = createCompareProductsTool({ commerce });

    const result = (await tool.execute({ query: "laptop" }, context)) as
      Product[];

    expect(result).toHaveLength(4);
  });
});

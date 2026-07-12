import { beforeEach, describe, expect, it, vi } from "vitest";
import { testMonitor, testProduct } from "@/tests/fixtures/products";

const commerceAdapter = {
  searchProducts: vi.fn(),
  searchProductsPaginated: undefined as undefined | ReturnType<typeof vi.fn>,
};

vi.mock("@/lib/supabase/adapter", () => ({ commerceAdapter }));

describe("GET /api/products", () => {
  beforeEach(() => {
    commerceAdapter.searchProducts.mockReset();
    commerceAdapter.searchProductsPaginated = undefined;
  });

  it("returns Supabase products without local catalog fallback", async () => {
    commerceAdapter.searchProducts.mockResolvedValue([
      testProduct,
      testMonitor,
    ]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request(
        "http://localhost/api/products?query=laptop&category=Laptop&priceMax=26000000",
      ),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.products).toHaveLength(2);
    expect(body.products[0]).toMatchObject({
      sku: testProduct.sku,
      category: "Laptop",
    });
    expect(body.categories).toEqual(["Laptop", "Monitor"]);
    expect(commerceAdapter.searchProducts).toHaveBeenCalledWith({
      query: "laptop",
      category: "Laptop",
      priceMax: 26000000,
    });
  });

  it("rejects invalid numeric filters", async () => {
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?priceMax=not-a-number"),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "priceMax must be a valid number",
    });
    expect(commerceAdapter.searchProducts).not.toHaveBeenCalled();
  });

  it("returns a clear setup error when Supabase env is missing", async () => {
    commerceAdapter.searchProducts.mockRejectedValue(
      new Error("Supabase environment is required"),
    );
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(new Request("http://localhost/api/products"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      error: "supabase_not_configured",
    });
  });

  it("returns an empty catalog when Supabase has no readable products", async () => {
    commerceAdapter.searchProducts.mockResolvedValue([]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(new Request("http://localhost/api/products"));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      products: [],
      categories: [],
      brands: [],
      hasExactMatches: true,
    });
  });

  it("returns suggestions from Supabase when a filtered search has no matching products", async () => {
    commerceAdapter.searchProducts
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([testProduct])
      .mockResolvedValueOnce([]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?query=M1502NAQ-BQ021W"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      products: [],
      suggestedProducts: [{ id: testProduct.id }],
      hasExactMatches: false,
    });
  });

  it("returns browse suggestions when a filtered search has no exact results", async () => {
    commerceAdapter.searchProducts
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([testProduct, testMonitor])
      .mockResolvedValueOnce([]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?query=unknown"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      products: [],
      suggestedProducts: [
        { id: testProduct.id, category: "Laptop" },
        { id: testMonitor.id, category: "Monitor" },
      ],
      categories: [],
      hasExactMatches: false,
    });
    expect(commerceAdapter.searchProducts).toHaveBeenNthCalledWith(1, {
      query: "unknown",
      category: undefined,
      brand: undefined,
      priceMin: undefined,
      priceMax: undefined,
    });
    expect(commerceAdapter.searchProducts).toHaveBeenNthCalledWith(2);
  });

  it("builds category brand facets from the full Supabase category result", async () => {
    commerceAdapter.searchProductsPaginated = vi
      .fn()
      .mockResolvedValueOnce({ products: [testProduct], total: 20 })
      .mockResolvedValueOnce({
        products: [testProduct, testMonitor],
        total: 160,
      })
      .mockResolvedValueOnce({
        products: [
          testProduct,
          { ...testProduct, id: "acer", brand: "Acer" },
          { ...testProduct, id: "dell", brand: "Dell" },
          { ...testProduct, id: "lenovo", brand: "Lenovo" },
        ],
        total: 20,
      });
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?category=Laptop"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      brands: ["Acer", "Dell", "Lenovo", "PhongVu"],
    });
    expect(commerceAdapter.searchProductsPaginated).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        category: "Laptop",
        limit: 500,
      }),
    );
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { testMonitor, testProduct } from "@/tests/fixtures/products";

const commerceAdapter = {
  searchProducts: vi.fn(),
};

vi.mock("@/infrastructues/supabase/adapter", () => ({ commerceAdapter }));

describe("GET /api/products", () => {
  beforeEach(() => {
    commerceAdapter.searchProducts.mockReset();
  });

  it("uses market catalog when Supabase-backed commerce search is sparse", async () => {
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
    expect(body.products).toHaveLength(5);
    expect(body.products[0]).toMatchObject({
      sku: "PV-260105700",
      category: "Laptop",
      priceOriginal: 20590000,
      priceSale: 17790000,
    });
    expect(body.categories).toEqual(["Laptop"]);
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

  it("returns demo products for browsing when Supabase has no readable products", async () => {
    commerceAdapter.searchProducts.mockResolvedValue([]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(new Request("http://localhost/api/products"));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.products.length).toBe(40);
    expect(body.products[0]).toMatchObject({
      sku: "PV-260105700",
      name: "Laptop Asus Vivobook 15 M1502NAQ-BQ021W (Ryzen 5 150/ 16GB/ 512GB/ Windows 11 Home)",
      priceOriginal: 20590000,
      priceSale: 17790000,
    });
  });

  it("searches demo products when Supabase has no matching products", async () => {
    commerceAdapter.searchProducts.mockResolvedValue([]);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?query=M1502NAQ-BQ021W"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      products: [
        {
          sku: "PV-260105700",
          name: "Laptop Asus Vivobook 15 M1502NAQ-BQ021W (Ryzen 5 150/ 16GB/ 512GB/ Windows 11 Home)",
          priceOriginal: 20590000,
          priceSale: 17790000,
        },
      ],
      hasExactMatches: true,
    });
  });

  it("returns browse suggestions when a filtered search has no exact results", async () => {
    commerceAdapter.searchProducts
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([testProduct, testMonitor]);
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
      categories: ["Laptop", "Monitor"],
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

  it("paginates products correctly", async () => {
    const mockProducts = Array.from({ length: 50 }, (_, i) => ({
      ...testProduct,
      id: `p-${i}`,
      sku: `SKU-${i}`,
    }));
    commerceAdapter.searchProducts.mockResolvedValue(mockProducts);
    const { GET } = await import("@/app/api/products/route");

    const response = await GET(
      new Request("http://localhost/api/products?page=2&limit=20"),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.products).toHaveLength(20);
    expect(body.products[0].id).toBe("p-20");
    expect(body.pagination).toEqual({
      total: 50,
      page: 2,
      limit: 20,
      totalPages: 3,
    });
  });
});

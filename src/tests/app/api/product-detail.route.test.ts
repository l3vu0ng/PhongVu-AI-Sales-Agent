import { beforeEach, describe, expect, it, vi } from "vitest";
import { testProduct, testPromotion } from "@/tests/fixtures/products";

const commerceAdapter = {
  getProductById: vi.fn(),
  getActivePromotions: vi.fn(),
};

vi.mock("@/infrastructues/supabase/adapter", () => ({ commerceAdapter }));

describe("GET /api/products/[id]", () => {
  beforeEach(() => {
    commerceAdapter.getProductById.mockReset();
    commerceAdapter.getActivePromotions.mockReset();
  });

  it("returns product details and promotions", async () => {
    commerceAdapter.getProductById.mockResolvedValue(testProduct);
    commerceAdapter.getActivePromotions.mockResolvedValue([testPromotion]);
    const { GET } = await import("@/app/api/products/[id]/route");

    const response = await GET(
      new Request(`http://localhost/api/products/${testProduct.id}`),
      { params: Promise.resolve({ id: testProduct.id }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      product: { id: testProduct.id, sku: testProduct.sku },
      promotions: [{ id: testPromotion.id }],
    });
    expect(commerceAdapter.getActivePromotions).toHaveBeenCalledWith({
      productId: testProduct.id,
      category: testProduct.category,
    });
  });

  it("returns 404 when product does not exist", async () => {
    commerceAdapter.getProductById.mockResolvedValue(null);
    const { GET } = await import("@/app/api/products/[id]/route");

    const response = await GET(new Request("http://localhost/api/products/x"), {
      params: Promise.resolve({ id: "missing-product" }),
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: "product not found",
    });
  });

  it("returns demo product details when Supabase has no matching product", async () => {
    commerceAdapter.getProductById.mockResolvedValue(null);
    commerceAdapter.getActivePromotions.mockResolvedValue([]);
    const { GET } = await import("@/app/api/products/[id]/route");

    const response = await GET(
      new Request(
        "http://localhost/api/products/20000000-0000-4000-8000-000000000001",
      ),
      {
        params: Promise.resolve({
          id: "20000000-0000-4000-8000-000000000001",
        }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      product: {
        sku: "PV-260105700",
        name: "Laptop Asus Vivobook 15 M1502NAQ-BQ021W (Ryzen 5 150/ 16GB/ 512GB/ Windows 11 Home)",
      },
      promotions: [],
    });
  });
});

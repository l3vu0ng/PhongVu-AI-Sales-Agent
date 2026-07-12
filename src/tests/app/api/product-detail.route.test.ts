import { beforeEach, describe, expect, it, vi } from "vitest";
import { testProduct, testPromotion } from "@/tests/fixtures/products";

const commerceAdapter = {
  getProductById: vi.fn(),
  getActivePromotions: vi.fn(),
  getWarrantyPolicyByCode: vi.fn(),
};

vi.mock("@/lib/supabase/adapter", () => ({ commerceAdapter }));

describe("GET /api/products/[id]", () => {
  beforeEach(() => {
    commerceAdapter.getProductById.mockReset();
    commerceAdapter.getActivePromotions.mockReset();
    commerceAdapter.getWarrantyPolicyByCode.mockReset();
  });

  it("returns product details, promotions, and warranty policy", async () => {
    commerceAdapter.getProductById.mockResolvedValue(testProduct);
    commerceAdapter.getActivePromotions.mockResolvedValue([testPromotion]);
    commerceAdapter.getWarrantyPolicyByCode.mockResolvedValue({
      id: "policy-1",
      code: "standard_24m",
      name: "Bảo hành tiêu chuẩn chính hãng 24 tháng",
      durationMonths: 24,
      createdAt: new Date("2026-07-01T00:00:00.000Z"),
      updatedAt: new Date("2026-07-01T00:00:00.000Z"),
    });
    const { GET } = await import("@/app/api/products/[id]/route");

    const response = await GET(
      new Request(`http://localhost/api/products/${testProduct.id}`),
      { params: Promise.resolve({ id: testProduct.id }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      product: { id: testProduct.id, sku: testProduct.sku },
      promotions: [{ id: testPromotion.id }],
      warrantyPolicy: { code: "standard_24m", durationMonths: 24 },
    });
    expect(commerceAdapter.getActivePromotions).toHaveBeenCalledWith({
      productId: testProduct.id,
      category: testProduct.category,
    });
    expect(commerceAdapter.getWarrantyPolicyByCode).toHaveBeenCalledWith(
      "standard_24m",
    );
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
});

import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";
import { testProduct } from "@/tests/fixtures/products";

vi.mock("@/lib/useCart", () => ({
  useCart: () => ({
    addProduct: vi.fn(),
  }),
}));

describe("ProductDetailClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        product: testProduct,
        promotions: [],
        warrantyPolicy: {
          id: "policy-1",
          code: "standard_24m",
          name: "Bảo hành tiêu chuẩn chính hãng 24 tháng",
          description: "Áp dụng theo chính sách của hãng.",
          durationMonths: 24,
          exchangePolicy: "Lỗi 1 đổi 1 trong 30 ngày đầu.",
          termsAndConditions: "Sản phẩm còn tem và hóa đơn mua hàng.",
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
        },
      }),
    } as Response);
  });

  it("renders the fetched warranty policy on the product detail page", async () => {
    render(<ProductDetailClient productId={testProduct.id} />);

    await waitFor(() => {
      expect(screen.getByText("Chính sách bảo hành")).not.toBeNull();
      expect(
        screen.getByText(/Bảo hành tiêu chuẩn chính hãng 24 tháng/),
      ).not.toBeNull();
      expect(screen.getByText(/Lỗi 1 đổi 1/)).not.toBeNull();
    });
  });
});

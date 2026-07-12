import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductSlider } from "@/components/home/ProductSlider";
import type { Product } from "@/core/types";

// Mock useCart hook inside ProductCard
vi.mock("@/infrastructues/useCart", () => ({
  useCart: () => ({
    addProduct: vi.fn(),
  }),
}));

const mockProducts: Product[] = Array.from({ length: 7 }, (_, i) => ({
  id: `product-${i}`,
  sku: `SKU-${i}`,
  name: `Mock Product ${i}`,
  category: "Laptop",
  brand: "MockBrand",
  priceOriginal: 10000000,
  priceSale: 9000000,
  installmentAvailable: false,
  stockStatus: "in_stock",
  imageUrls: ["/image.jpg"],
  specs: {},
  dataVersion: "test",
  lastSeenAt: new Date("2026-07-11T00:00:00.000Z"),
  confidence: 1,
  createdAt: new Date("2026-07-11T00:00:00.000Z"),
  updatedAt: new Date("2026-07-11T00:00:00.000Z"),
}));

describe("ProductSlider", () => {
  it("renders first page of products and handles pagination navigation", () => {
    render(<ProductSlider products={mockProducts} />);

    // Page 0 should render products 0 to 4
    for (let i = 0; i < 5; i++) {
      expect(screen.getByText(`Mock Product ${i}`)).toBeDefined();
    }
    // Product 5 and 6 should not be visible on page 0
    expect(screen.queryByText("Mock Product 5")).toBeNull();
    expect(screen.queryByText("Mock Product 6")).toBeNull();

    // Left arrow should not be visible on page 0
    expect(screen.queryByLabelText("Previous products")).toBeNull();

    // Click Next/Right arrow
    const rightArrow = screen.getByLabelText("Next products");
    fireEvent.click(rightArrow);

    // Page 1 should render products 5 and 6
    expect(screen.getByText("Mock Product 5")).toBeDefined();
    expect(screen.getByText("Mock Product 6")).toBeDefined();
    // Products 0 to 4 should no longer be visible
    expect(screen.queryByText("Mock Product 0")).toBeNull();

    // Left arrow should now be visible, and Right arrow should be gone (since we are on the last page)
    const leftArrow = screen.getByLabelText("Previous products");
    expect(screen.queryByLabelText("Next products")).toBeNull();

    // Click Left/Prev arrow
    fireEvent.click(leftArrow);

    // Should return to page 0 products
    expect(screen.getByText("Mock Product 0")).toBeDefined();
    expect(screen.queryByText("Mock Product 5")).toBeNull();
  });
});

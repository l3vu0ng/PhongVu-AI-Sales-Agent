import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartAddFeedback } from "@/components/layout/CartAddFeedback";
import { testProduct } from "@/tests/fixtures/products";

describe("CartAddFeedback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a blue-white confirmation when a product is added to cart", () => {
    render(<CartAddFeedback />);

    act(() => {
      window.dispatchEvent(
        new CustomEvent("phongvu-cart-added", {
          detail: {
            productId: testProduct.id,
            productImageUrl: testProduct.imageUrls[0],
            productName: testProduct.name,
            quantity: 1,
          },
        }),
      );
    });

    expect(screen.getByRole("status").textContent).toContain("Added to cart");
    expect(screen.getByRole("status").textContent).toContain(testProduct.name);
    expect(screen.getByAltText(testProduct.name).getAttribute("src")).toBe(
      testProduct.imageUrls[0],
    );

    act(() => {
      vi.advanceTimersByTime(2600);
    });

    expect(screen.queryByRole("status")).toBeNull();
  });
});

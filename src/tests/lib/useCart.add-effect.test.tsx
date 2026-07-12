import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCart } from "@/infrastructues/useCart";
import { testProduct } from "@/tests/fixtures/products";

function AddProductButton() {
  const { addProduct } = useCart();
  return (
    <button type="button" onClick={() => addProduct(testProduct, 2)}>
      Add
    </button>
  );
}

describe("useCart add effect event", () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn().mockResolvedValue({ ok: true } as Response);
  });

  it("dispatches a global add-to-cart event with product details", async () => {
    const listener = vi.fn();
    window.addEventListener("phongvu-cart-added", listener);

    render(<AddProductButton />);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(() => {
      expect(listener).toHaveBeenCalledTimes(1);
    });
    const event = listener.mock.calls[0]?.[0] as CustomEvent;
    expect(event.detail).toMatchObject({
      productId: testProduct.id,
      productImageUrl: testProduct.imageUrls[0],
      productName: testProduct.name,
      quantity: 2,
    });

    window.removeEventListener("phongvu-cart-added", listener);
  });
});

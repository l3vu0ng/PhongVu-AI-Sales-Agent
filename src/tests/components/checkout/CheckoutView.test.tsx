import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CheckoutView } from "@/components/checkout/CheckoutView";

const pushMock = vi.fn();
const emptyCartMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("@/lib/session", () => ({
  getSessionId: vi.fn(() => "session-1"),
}));

vi.mock("@/lib/useCart", () => ({
  useCart: () => ({
    items: [
      {
        productId: "product-1",
        quantity: 1,
        unitPrice: 25990000,
        productSnapshot: {
          name: "ASUS TUF Gaming A15",
        },
      },
    ],
    subtotal: 25990000,
    emptyCart: emptyCartMock,
  }),
}));

describe("CheckoutView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ orderId: "order-1" }),
    } as Response);
  });

  it("submits order details when place order is clicked", async () => {
    render(<CheckoutView />);

    fireEvent.change(screen.getByPlaceholderText("John Doe"), {
      target: { value: "John Doe" },
    });
    fireEvent.change(screen.getByPlaceholderText("+84..."), {
      target: { value: "+84909090909" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Street, ward, district, city..."),
      {
        target: { value: "123 Nguyen Trai, Ho Chi Minh City" },
      },
    );

    fireEvent.click(screen.getByRole("button", { name: "Place order" }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/orders",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"sessionId":"session-1"'),
        }),
      );
      expect(emptyCartMock).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith(
        "/checkout/success?orderId=order-1",
      );
    });
  });
});

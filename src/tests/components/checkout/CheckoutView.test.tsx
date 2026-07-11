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

vi.mock("@/infrastructues/session", () => ({
  getSessionId: vi.fn(() => "session-1"),
}));

vi.mock("@/infrastructues/useCart", () => ({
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

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("submits checkout through mock payment so payment is recorded", async () => {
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
        "/api/checkout/payment",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"sessionId":"session-1"'),
        }),
      );
      const [, request] = vi.mocked(global.fetch).mock.calls[0];
      const body = JSON.parse(String(request?.body));
      expect(body).toMatchObject({
        customer: {
          name: "John Doe",
          phone: "+84909090909",
          shippingAddress: "123 Nguyen Trai, Ho Chi Minh City",
        },
        paymentMethod: "card",
      });
      expect(emptyCartMock).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith(
        "/checkout/success?orderId=order-1",
      );
    });
  });
});

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@astryxdesign/core/Toast";
import type { PaymentMethod } from "@/core/types";
import { useCart } from "@/infrastructues/useCart";
import { formatVnd } from "@/infrastructues/format";
import { EmptyState } from "@/components/ui/StateViews";
import { getSessionId } from "@/infrastructues/session";

export function CheckoutView() {
  const router = useRouter();
  const { items, subtotal, emptyCart } = useCart();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  if (!items.length) {
    return (
      <EmptyState
        title="Your cart is empty"
        text="Add products before moving to checkout."
        actionHref="/products"
        actionLabel="View products"
      />
    );
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const customerName = formData.get("customerName") as string;
    const customerPhone = formData.get("customerPhone") as string;
    const shippingAddress = formData.get("shippingAddress") as string;

    try {
      const sessionId = getSessionId() || "test-session";

      const response = await fetch("/api/checkout/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          customer: {
            name: customerName,
            phone: customerPhone,
            shippingAddress,
          },
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            productSnapshot: item.productSnapshot,
          })),
          paymentMethod: "card" satisfies PaymentMethod,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to place order");
      }

      const data = (await response.json()) as {
        orderId?: string;
        paymentId?: string;
        status?: string;
        transactionId?: string;
      };

      emptyCart();
      toast({ body: "Order placed successfully. Your receipt is ready." });
      if (data.orderId) {
        router.push(`/checkout/success?orderId=${data.orderId}`);
        return;
      }
      router.push("/products");
    } catch (error) {
      console.error("Order error:", error);
      toast({
        body: "Something went wrong while placing the order. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="checkout-layout pv-container"
      style={{ marginTop: "24px", display: "flex", gap: "24px" }}
    >
      <section
        style={{
          flex: 2,
          padding: "24px",
          backgroundColor: "#fff",
          borderRadius: "8px",
          border: "1px solid #e0e0e0",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <h2 style={{ fontSize: "18px", fontWeight: 600 }}>
          Shipping information
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "13px", fontWeight: 500 }}>
              Full name
            </label>
            <input
              name="customerName"
              required
              style={{
                padding: "12px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
              }}
              placeholder="John Doe"
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "13px", fontWeight: 500 }}>
              Phone number
            </label>
            <input
              name="customerPhone"
              required
              type="tel"
              style={{
                padding: "12px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
              }}
              placeholder="+84..."
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <label style={{ fontSize: "13px", fontWeight: 500 }}>Address</label>
          <input
            name="shippingAddress"
            required
            style={{
              padding: "12px",
              border: "1px solid #e0e0e0",
              borderRadius: "4px",
            }}
            placeholder="Street, ward, district, city..."
          />
        </div>
      </section>

      <aside
        style={{
          flex: 1,
          position: "sticky",
          top: "24px",
          height: "fit-content",
        }}
      >
        <div
          style={{
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            backgroundColor: "#fff",
            borderRadius: "8px",
            border: "1px solid #e0e0e0",
          }}
        >
          <h2 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>
            Order summary
          </h2>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              maxHeight: "300px",
              overflowY: "auto",
            }}
          >
            {items.map((i) => (
              <div
                key={i.productId}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "14px",
                }}
              >
                <span style={{ color: "#444" }}>
                  {i.quantity}x {i.productSnapshot.name}
                </span>
                <strong style={{ color: "#333" }}>
                  {formatVnd(i.unitPrice * i.quantity)}
                </strong>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: "16px",
              borderTop: "1px solid #eee",
            }}
          >
            <span style={{ color: "#666", fontSize: "14px" }}>Total</span>
            <strong style={{ fontSize: "20px", color: "#d71920" }}>
              {formatVnd(subtotal)}
            </strong>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="pv-btn-primary"
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "16px",
              padding: "14px",
              fontSize: "15px",
            }}
          >
            {loading ? "Processing..." : "Place order"}
          </button>
        </div>
      </aside>
    </form>
  );
}

"use client";

import { EmptyState } from "@/components/ui/StateViews";
import { formatVnd } from "@/infrastructues/format";
import { useCart } from "@/infrastructues/useCart";
import Link from "next/link";

export function CartView() {
  const { items, subtotal, setQuantity, removeProduct } = useCart();

  if (!items.length) {
    return (
      <EmptyState
        title="Your cart is empty"
        text="Add products from the catalog to start checkout."
        actionHref="/products"
        actionLabel="View products"
      />
    );
  }

  return (
    <section
      className="cart-layout pv-container"
      style={{ marginTop: "24px", display: "flex", gap: "24px" }}
    >
      <div
        className="cart-items"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          flex: 2,
        }}
      >
        {items.map((item) => (
          <article
            className="cart-row"
            key={item.productId}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              backgroundColor: "#fff",
              borderRadius: "8px",
              border: "1px solid #e0e0e0",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                flex: 1,
                paddingRight: "16px",
              }}
            >
              <strong
                style={{ fontSize: "15px", fontWeight: 500, color: "#333" }}
              >
                {item.productSnapshot.name}
              </strong>
              <p
                style={{ color: "#d71920", fontSize: "15px", fontWeight: 600 }}
              >
                {formatVnd(item.unitPrice)}
              </p>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
              }}
            >
              <button
                type="button"
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#f9f9f9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                  borderRight: "1px solid #e0e0e0",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
                onClick={() => setQuantity(item.productId, item.quantity - 1)}
              >
                -
              </button>
              <span
                style={{
                  minWidth: "32px",
                  textAlign: "center",
                  fontWeight: 500,
                  fontSize: "14px",
                }}
              >
                {item.quantity}
              </span>
              <button
                type="button"
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#f9f9f9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                  borderLeft: "1px solid #e0e0e0",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
                onClick={() => setQuantity(item.productId, item.quantity + 1)}
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => removeProduct(item.productId)}
              style={{
                marginLeft: "16px",
                color: "#999",
                fontSize: "13px",
                cursor: "pointer",
                background: "none",
                border: "none",
              }}
            >
              Remove
            </button>
          </article>
        ))}
      </div>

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
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: "16px",
              borderBottom: "1px solid #eee",
            }}
          >
            <span style={{ color: "#666", fontSize: "14px" }}>Subtotal</span>
            <strong style={{ fontSize: "20px", color: "#d71920" }}>
              {formatVnd(subtotal)}
            </strong>
          </div>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <Link
              href="/checkout"
              className="pv-btn-primary"
              style={{
                display: "flex",
                justifyContent: "center",
                textDecoration: "none",
                padding: "12px",
                fontSize: "15px",
              }}
            >
              Checkout now
            </Link>
            <Link
              href="/products"
              style={{
                textAlign: "center",
                padding: "12px",
                fontWeight: 500,
                color: "#0065EE",
                border: "1px solid #0065EE",
                borderRadius: "4px",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </aside>
    </section>
  );
}

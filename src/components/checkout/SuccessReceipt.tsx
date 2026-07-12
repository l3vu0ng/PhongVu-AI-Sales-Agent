"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { OrderConfirmation, PaymentMethod } from "@/core/types";
import { ErrorState } from "@/components/ui/StateViews";
import { formatDate, formatVnd } from "@/infrastructues/format";

const paymentMethodLabels: Record<PaymentMethod, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  cod: "Cash on delivery",
};

export function SuccessReceipt() {
  const orderId = useSearchParams().get("orderId");
  const [data, setData] = useState<OrderConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/orders/${orderId}/confirmation`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load order details");
        return (await response.json()) as OrderConfirmation;
      })
      .then(setData)
      .catch((fetchError: Error) => setError(fetchError.message));
  }, [orderId]);

  if (!orderId) return <ErrorState message="Missing order id" />;
  if (error) return <ErrorState message={error} />;
  if (!data) {
    return (
      <div className="success-page-container">
        <div className="receipt-card" style={{ textAlign: "center" }}>
          <h2 className="receipt-title" style={{ fontSize: "20px" }}>
            Loading receipt...
          </h2>
        </div>
      </div>
    );
  }

  const paymentStatus = data.payment?.status ?? data.order.status;
  const transactionId = data.payment?.transactionId ?? "Pending";
  const paymentMethod = data.payment?.provider
    ? paymentMethodLabels[data.payment.provider]
    : "Pending";

  return (
    <div className="success-page-container">
      {/* Hero Card */}
      <div className="receipt-card">
        <div className="receipt-badges">
          <span className="receipt-badge success">Payment successful</span>
          <span
            className={`receipt-badge ${paymentStatus === "paid" ? "success" : "warning"}`}
          >
            {paymentStatus.toUpperCase()}
          </span>
        </div>

        <h1 className="receipt-title">Order confirmed</h1>
        <p className="receipt-subtitle">
          Thank you. Your Phong Vu order is recorded and ready for the next
          step.
        </p>

        <div className="receipt-details-band-new">
          <div className="receipt-details-block">
            <span className="receipt-details-label">Order ID</span>
            <span className="receipt-details-value">{data.order.id}</span>
          </div>
          <div
            className="receipt-details-block"
            style={{ textAlign: "right", alignItems: "flex-end" }}
          >
            <span className="receipt-details-label">Total paid</span>
            <span className="receipt-details-value price">
              {formatVnd(data.order.subtotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Grid details */}
      <div className="receipt-grid">
        <div className="receipt-info-card">
          <h3 className="receipt-info-title">Order Info</h3>
          <div className="receipt-info-list">
            <div className="receipt-info-row">
              <span className="receipt-info-label">Created</span>
              <span className="receipt-info-val">
                {formatDate(data.order.createdAt)}
              </span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Order status</span>
              <span
                className="receipt-info-val"
                style={{ textTransform: "capitalize" }}
              >
                {data.order.status}
              </span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Items</span>
              <span className="receipt-info-val">{data.items.length}</span>
            </div>
          </div>
        </div>

        <div className="receipt-info-card">
          <h3 className="receipt-info-title">Payment Info</h3>
          <div className="receipt-info-list">
            <div className="receipt-info-row">
              <span className="receipt-info-label">Method</span>
              <span className="receipt-info-val">{paymentMethod}</span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Status</span>
              <span
                className="receipt-info-val"
                style={{ textTransform: "capitalize" }}
              >
                {paymentStatus}
              </span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Transaction ID</span>
              <span className="receipt-info-val">{transactionId}</span>
            </div>
          </div>
        </div>

        <div className="receipt-info-card">
          <h3 className="receipt-info-title">Customer Info</h3>
          <div className="receipt-info-list">
            <div className="receipt-info-row">
              <span className="receipt-info-label">Name</span>
              <span className="receipt-info-val">
                {data.order.customerName}
              </span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Phone</span>
              <span className="receipt-info-val">
                {data.order.customerPhone ?? "Not provided"}
              </span>
            </div>
            <div className="receipt-info-row">
              <span className="receipt-info-label">Email</span>
              <span className="receipt-info-val">
                {data.order.customerEmail ?? "Not provided"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Shipping Address */}
      <div className="receipt-info-card">
        <h3 className="receipt-info-title">Shipping Address</h3>
        <p
          style={{
            margin: 0,
            fontSize: "14px",
            color: "#374151",
            lineHeight: 1.5,
            fontWeight: 500,
          }}
        >
          {data.order.shippingAddress}
        </p>
      </div>

      {/* Purchased Items Card */}
      <div className="receipt-card">
        <h3 className="receipt-info-title" style={{ marginBottom: "16px" }}>
          Purchased Items
        </h3>
        <div className="receipt-items-list">
          {data.items.map((item) => (
            <div className="receipt-item-row-new" key={item.id}>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "2px" }}
              >
                <span className="receipt-item-name">
                  {item.productSnapshot.name}
                </span>
                <span className="receipt-item-meta">
                  SKU: {item.productSnapshot.sku} | Qty: {item.quantity}
                </span>
              </div>
              <span className="receipt-item-price">
                {formatVnd(item.unitPrice * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="receipt-grand-total-row">
          <span className="receipt-grand-total-label">Total paid</span>
          <span className="receipt-grand-total-val">
            {formatVnd(data.order.subtotal)}
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="receipt-actions">
        <Link href="/products" className="button button-primary">
          Continue shopping
        </Link>
        <Link href="/cart" className="button button-secondary">
          Cart support
        </Link>
      </div>
    </div>
  );
}

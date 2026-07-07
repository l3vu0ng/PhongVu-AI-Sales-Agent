"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { OrderConfirmation } from "@/core/types";
import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/StateViews";
import { formatDate, formatVnd } from "@/lib/format";

export function SuccessReceipt() {
  const orderId = useSearchParams().get("orderId");
  const [data, setData] = useState<OrderConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) {
      return;
    }
    fetch(`/api/orders/${orderId}/confirmation`)
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(data.message ?? "Unable to load order details");
        }
        return (await response.json()) as OrderConfirmation;
      })
      .then(setData)
      .catch((fetchError: Error) => setError(fetchError.message));
  }, [orderId]);

  if (!orderId) return <ErrorState message="Missing order id" />;
  if (error) return <ErrorState message={error} />;
  if (!data) {
    return (
      <section className="state-panel">
        <h1>Loading receipt</h1>
        <p>Please wait a moment.</p>
      </section>
    );
  }

  return (
    <Reveal className="success-page">
      <section className="success-receipt reveal-item">
        <span className="receipt-kicker">Payment successful</span>
        <h1>Order {data.order.id}</h1>
        <p>Created at: {formatDate(data.order.createdAt)}</p>
        <div className="review-total">
          <span>Total paid</span>
          <strong>{formatVnd(data.order.subtotal)}</strong>
        </div>
        <p>Status: {data.payment?.status ?? data.order.status}</p>
        <LinkButton href="/products">Continue shopping</LinkButton>
      </section>
    </Reveal>
  );
}

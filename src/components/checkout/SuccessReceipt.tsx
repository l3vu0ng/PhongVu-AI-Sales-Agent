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
          throw new Error(data.message ?? "Không tải được đơn hàng");
        }
        return (await response.json()) as OrderConfirmation;
      })
      .then(setData)
      .catch((fetchError: Error) => setError(fetchError.message));
  }, [orderId]);

  if (!orderId) return <ErrorState message="Thiếu mã đơn hàng" />;
  if (error) return <ErrorState message={error} />;
  if (!data) {
    return (
      <section className="state-panel">
        <h1>Đang tải biên nhận</h1>
        <p>Vui lòng chờ trong giây lát.</p>
      </section>
    );
  }

  return (
    <Reveal className="success-page">
      <section className="success-receipt reveal-item">
        <span className="receipt-kicker">Thanh toán thành công</span>
        <h1>Đơn hàng {data.order.id}</h1>
        <p>Thời gian tạo: {formatDate(data.order.createdAt)}</p>
        <div className="review-total">
          <span>Tổng thanh toán</span>
          <strong>{formatVnd(data.order.subtotal)}</strong>
        </div>
        <p>Trạng thái: {data.payment?.status ?? data.order.status}</p>
        <LinkButton href="/products">Tiếp tục mua sắm</LinkButton>
      </section>
    </Reveal>
  );
}

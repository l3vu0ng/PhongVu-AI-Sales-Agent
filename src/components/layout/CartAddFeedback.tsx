"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

type CartAddedDetail = {
  productId: string;
  productImageUrl?: string;
  productName: string;
  quantity: number;
};

export function CartAddFeedback() {
  const [detail, setDetail] = useState<CartAddedDetail | null>(null);

  useEffect(() => {
    let timer: number | undefined;

    function showFeedback(event: Event) {
      const nextDetail = (event as CustomEvent<CartAddedDetail>).detail;
      if (!nextDetail?.productName) return;
      setDetail(nextDetail);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setDetail(null), 2400);
    }

    window.addEventListener("phongvu-cart-added", showFeedback);
    return () => {
      window.removeEventListener("phongvu-cart-added", showFeedback);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!detail) return null;

  return (
    <div className="cart-add-feedback" role="status" aria-live="polite">
      <span className="cart-add-feedback-media">
        {detail.productImageUrl ? (
          <img src={detail.productImageUrl} alt={detail.productName} />
        ) : (
          <span className="cart-add-feedback-icon" aria-hidden="true" />
        )}
      </span>
      <span>
        <strong>Added to cart</strong>
        <small>{detail.productName}</small>
        {detail.quantity > 1 ? (
          <small>Quantity: {detail.quantity}</small>
        ) : null}
      </span>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useCart } from "@/lib/useCart";
import { formatVnd } from "@/lib/format";
import { EmptyState } from "@/components/ui/StateViews";

export function CheckoutView() {
  const { items, subtotal, emptyCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (success) {
    return (
      <EmptyState
        title="Đặt hàng thành công!"
        text="Cảm ơn bạn đã mua sắm tại hệ thống."
        actionHref="/products"
        actionLabel="Tiếp tục mua hàng"
      />
    );
  }

  if (!items.length) {
    return (
      <EmptyState
        title="Giỏ hàng trống"
        text="Vui lòng thêm sản phẩm trước khi thanh toán."
        actionHref="/products"
        actionLabel="Xem sản phẩm"
      />
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    emptyCart();
    setSuccess(true);
  };

  return (
    <section
      className="checkout-layout pv-container"
      style={{ marginTop: "24px", display: "flex", gap: "24px" }}
    >
      <form
        onSubmit={submit}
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
          Thông tin giao hàng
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
              Họ và tên
            </label>
            <input
              required
              style={{
                padding: "12px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
              }}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "13px", fontWeight: 500 }}>
              Số điện thoại
            </label>
            <input
              required
              type="tel"
              style={{
                padding: "12px",
                border: "1px solid #e0e0e0",
                borderRadius: "4px",
              }}
              placeholder="0909..."
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <label style={{ fontSize: "13px", fontWeight: 500 }}>Địa chỉ</label>
          <input
            required
            style={{
              padding: "12px",
              border: "1px solid #e0e0e0",
              borderRadius: "4px",
            }}
            placeholder="Số nhà, đường, phường/xã..."
          />
        </div>
      </form>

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
            Đơn hàng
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
            <span style={{ color: "#666", fontSize: "14px" }}>Tổng cộng</span>
            <strong style={{ fontSize: "20px", color: "#d71920" }}>
              {formatVnd(subtotal)}
            </strong>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="pv-btn-primary"
            onClick={submit}
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "16px",
              padding: "14px",
              fontSize: "15px",
            }}
          >
            {loading ? "Đang xử lý..." : "Đặt hàng"}
          </button>
        </div>
      </aside>
    </section>
  );
}

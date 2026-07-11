"use client";

import Link from "next/link";
import { useCart } from "@/infrastructues/useCart";

export function StoreHeader() {
  const { count } = useCart();

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        width: "100%",
        borderBottom: "1px solid #f3f4f6",
        backgroundColor: "#fff",
      }}
    >
      {/* Top Tier: Blue Theme */}
      <div style={{ backgroundColor: "var(--pv-blue)", color: "#fff" }}>
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 24px",
          }}
        >
          <Link
            href="/"
            style={{
              fontSize: "1.5rem",
              fontWeight: "bold",
              letterSpacing: "-0.05em",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span
              style={{
                backgroundColor: "#fff",
                color: "var(--pv-blue)",
                borderRadius: "9999px",
                width: "40px",
                height: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
              }}
            >
              PV
            </span>
            PHONGVU
          </Link>

          <form className="header-search-bar" action="/products">
            <input
              name="query"
              placeholder="What are you shopping for today?"
            />
          </form>

          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: "24px",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            <Link href="/products" className="nav-link">
              Products
            </Link>
            <Link href="/cart" className="cart-pill">
              Cart
              <span>{count}</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

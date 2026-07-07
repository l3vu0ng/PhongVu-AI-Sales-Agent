import Link from "next/link";
import React from "react";

export function HomeHero() {
  return (
    <section
      className="pv-container"
      style={{ display: "flex", gap: "12px", margin: "16px auto" }}
    >
      <aside
        style={{
          width: "220px",
          backgroundColor: "#fff",
          borderRadius: "8px",
          padding: "12px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
        }}
      >
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            fontSize: "14px",
            lineHeight: 2.5,
            fontWeight: 500,
          }}
        >
          <li>
            <Link
              href="/products?category=Laptop"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              💻 Laptop
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=Màn hình máy tính"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🖥️ Monitors
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=PC - Máy tính bàn"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🖧 Desktop PCs
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=Sản phẩm Apple"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🍎 Apple Devices
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=Phụ kiện"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🎧 Accessories
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=Gaming Gear"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🎮 Gaming Gear
            </Link>
          </li>
          <li>
            <Link
              href="/products?category=Thiết bị âm thanh"
              className="nav-link"
              style={{
                textDecoration: "none",
                color: "#333",
                display: "block",
              }}
            >
              🔊 Audio Gear
            </Link>
          </li>
        </ul>
      </aside>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", gap: "12px", height: "300px" }}>
          <div
            style={{
              flex: 2,
              backgroundColor: "#0065EE",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: "24px",
              fontWeight: "bold",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "20px",
                left: "20px",
                fontSize: "32px",
                textShadow: "0 2px 4px rgba(0,0,0,0.3)",
              }}
            >
              WEEKEND FLASH SALE
            </div>
            <div
              style={{
                position: "absolute",
                bottom: "20px",
                right: "20px",
                fontSize: "16px",
                backgroundColor: "#ff3b30",
                padding: "8px 16px",
                borderRadius: "20px",
              }}
            >
              From VND 9,990,000
            </div>
          </div>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                flex: 1,
                backgroundColor: "#0055c4",
                borderRadius: "8px",
                color: "white",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
              }}
            >
              Gaming laptops up to 10% off
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: "#0055c4",
                borderRadius: "8px",
                color: "white",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
              }}
            >
              PC bundles with bonus gear
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", height: "120px" }}>
          <div
            style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "8px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px",
              textAlign: "center",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            100% genuine warranty coverage
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "8px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px",
              textAlign: "center",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Fast 2-hour delivery
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "8px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px",
              textAlign: "center",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            0% installment plans
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "8px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px",
              textAlign: "center",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            15-day easy returns
          </div>
        </div>
      </div>
    </section>
  );
}

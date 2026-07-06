"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import type { Product, Promotion } from "@/core/types";
import { useCart } from "@/lib/useCart";
import { ErrorState, SkeletonGrid } from "@/components/ui/StateViews";
import { Reveal } from "@/components/motion/Reveal";
import { PriceDisplay } from "./PriceDisplay";
import { StockBadge } from "./StockBadge";
import {
  addVietnameseAccents,
  mapSpecKey,
  filterSpecKeys,
} from "@/lib/textUtils";

export function ProductDetailClient({ productId }: { productId: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { addProduct } = useCart();

  useEffect(() => {
    fetch(`/api/products/${productId}`)
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(data.message ?? "Không tìm thấy sản phẩm");
        }
        return (await response.json()) as {
          product: Product;
          promotions: Promotion[];
        };
      })
      .then((data) => {
        setProduct(data.product);
        setPromotions(data.promotions);
      })
      .catch((fetchError: Error) => setError(fetchError.message));
  }, [productId]);

  if (error) return <ErrorState message={error} />;
  if (!product) return <SkeletonGrid />;

  const specs = Object.entries(product.specs).filter(([k]) =>
    filterSpecKeys(k),
  );

  return (
    <Reveal
      className="detail-layout pv-container"
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
        gap: "24px",
        alignItems: "start",
        marginTop: "24px",
        backgroundColor: "#fff",
        padding: "24px",
        borderRadius: "8px",
      }}
    >
      {/* Left side: Image */}
      <section
        className="reveal-item"
        style={{ position: "sticky", top: "120px" }}
      >
        <div
          style={{
            width: "100%",
            aspectRatio: "1",
            backgroundColor: "#fff",
            border: "1px solid #e0e0e0",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          {product.imageUrls[0] ? (
            <img
              src={product.imageUrls[0]}
              alt={product.name}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : (
            <div style={{ color: "#9ca3af", fontFamily: "monospace" }}>
              {product.brand}
            </div>
          )}
        </div>
      </section>

      {/* Right side: Detailed info */}
      <section
        className="reveal-item"
        style={{ display: "flex", flexDirection: "column", gap: "16px" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ fontSize: "13px", color: "#666" }}>
            Thương hiệu:{" "}
            <strong style={{ color: "#0065EE" }}>{product.brand}</strong> | SKU:{" "}
            <strong>{product.sku}</strong>
          </span>
          <StockBadge status={product.stockStatus} />
        </div>

        <h1
          style={{
            fontSize: "24px",
            fontWeight: 600,
            color: "#333",
            lineHeight: 1.4,
          }}
        >
          {product.name}
        </h1>

        <div
          style={{
            padding: "16px 0",
            borderTop: "1px solid #eee",
            borderBottom: "1px solid #eee",
          }}
        >
          <PriceDisplay product={product} />
        </div>

        {/* Specs moved up */}
        <div
          style={{
            backgroundColor: "#F7F9FC",
            border: "1px solid #e0e0e0",
            borderRadius: "8px",
            padding: "16px",
          }}
        >
          <h3
            style={{
              fontSize: "15px",
              fontWeight: 600,
              marginBottom: "12px",
              color: "#333",
            }}
          >
            Thông số nổi bật
          </h3>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            {specs.map(([key, value]) => (
              <li key={key} style={{ display: "flex", fontSize: "14px" }}>
                <span style={{ width: "120px", color: "#666" }}>
                  {mapSpecKey(key)}:
                </span>
                <strong style={{ color: "#333", flex: 1 }}>
                  {String(value)}
                </strong>
              </li>
            ))}
          </ul>
        </div>

        <div style={{ display: "flex", gap: "16px", marginTop: "16px" }}>
          <button
            type="button"
            className="pv-btn-primary"
            onClick={() => addProduct(product)}
            disabled={product.stockStatus === "out_of_stock"}
            style={{
              padding: "14px 32px",
              fontSize: "16px",
              fontWeight: 600,
              width: "100%",
              opacity: product.stockStatus === "out_of_stock" ? 0.5 : 1,
            }}
          >
            Thêm vào giỏ
          </button>
        </div>

        {promotions.length ? (
          <div
            style={{
              marginTop: "16px",
              padding: "16px",
              border: "1px dashed #0065EE",
              borderRadius: "8px",
              backgroundColor: "#f0f7ff",
            }}
          >
            <strong
              style={{
                display: "block",
                color: "#0065EE",
                marginBottom: "8px",
                fontSize: "14px",
              }}
            >
              Khuyến mãi đang áp dụng
            </strong>
            {promotions.map((promotion) => (
              <p
                key={promotion.id}
                style={{ fontSize: "13px", color: "#333", marginBottom: "4px" }}
              >
                • {promotion.title}
              </p>
            ))}
          </div>
        ) : null}

        <div style={{ marginTop: "24px" }}>
          <h3
            style={{ fontSize: "18px", fontWeight: 600, marginBottom: "12px" }}
          >
            Mô tả sản phẩm
          </h3>
          <p style={{ color: "#444", fontSize: "14px", lineHeight: 1.6 }}>
            {addVietnameseAccents(product.description)}
          </p>
        </div>
      </section>
    </Reveal>
  );
}

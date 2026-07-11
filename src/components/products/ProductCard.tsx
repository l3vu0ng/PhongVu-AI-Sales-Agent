"use client";

/* eslint-disable @next/next/no-img-element */

import React from "react";
import Link from "next/link";
import { Badge } from "@astryxdesign/core/Badge";
import { useToast } from "@astryxdesign/core/Toast";
import type { Product } from "@/core/types";
import { PriceDisplay } from "./PriceDisplay";
import { StockBadge } from "./StockBadge";
import { useCart } from "@/infrastructues/useCart";
import { getHighlightedSpecs, mapSpecKey } from "@/infrastructues/textUtils";

export function ProductCard({ product }: { product: Product }) {
  const { addProduct } = useCart();
  const toast = useToast();
  const image = product.imageUrls?.[0];
  const highlightedSpecs = getHighlightedSpecs({
    category: product.category,
    specs: product.specs,
    limit: 3,
  });

  return (
    <article
      className="pv-product-card"
      style={{
        border: "1px solid #e0e0e0",
        borderRadius: "8px",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#fff",
        transition: "all 0.2s",
      }}
    >
      <Link
        href={`/products/${product.id}`}
        style={{
          textDecoration: "none",
          color: "inherit",
          flex: 1,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            position: "relative",
            paddingBottom: "100%",
            marginBottom: "12px",
            backgroundColor: "#F7F9FC",
            borderRadius: "8px",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "8px",
              left: "8px",
              zIndex: 20,
            }}
          >
            <StockBadge status={product.stockStatus} />
          </div>
          {image ? (
            <img
              src={image}
              alt={product.name}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                mixBlendMode: "multiply",
                padding: "16px",
              }}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#9ca3af",
                fontFamily: "monospace",
                fontSize: "14px",
              }}
            >
              {product.brand}
            </div>
          )}
        </div>

        <span
          style={{
            fontSize: "10px",
            textTransform: "uppercase",
            letterSpacing: "0.2em",
            fontWeight: 500,
            color: "#6b7280",
            marginBottom: "8px",
          }}
        >
          {product.brand}
        </span>

        <span
          style={{
            fontSize: "11px",
            color: "#6b7280",
            marginBottom: "6px",
          }}
        >
          SKU: {product.sku}
        </span>

        <h3
          className="line-clamp-2"
          style={{
            fontSize: "14px",
            fontWeight: 400,
            color: "#333",
            lineHeight: 1.5,
            marginBottom: "8px",
            height: "42px",
          }}
        >
          {product.name}
        </h3>

        <div
          className="pv-specs"
          style={{
            fontSize: "12px",
            color: "#666",
            marginBottom: "8px",
            minHeight: "54px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          {highlightedSpecs.map(([key, value]) => (
            <span key={key}>
              {mapSpecKey(key)}: {value}
            </span>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            marginBottom: "10px",
          }}
        >
          {product.warrantyMonths ? (
            <span
              style={{
                fontSize: "11px",
                color: "#0f5132",
                backgroundColor: "#d1e7dd",
                borderRadius: "999px",
                padding: "4px 8px",
              }}
            >
              {product.warrantyMonths}-month warranty
            </span>
          ) : null}
          {product.installmentAvailable ? (
            <span
              style={{
                fontSize: "11px",
                color: "#0c63e7",
                backgroundColor: "#e7f1ff",
                borderRadius: "999px",
                padding: "4px 8px",
              }}
            >
              Installments available
            </span>
          ) : null}
          {typeof product.rating === "number" ? (
            <span
              style={{
                fontSize: "11px",
                color: "#7a4d00",
                backgroundColor: "#fff3cd",
                borderRadius: "999px",
                padding: "4px 8px",
              }}
            >
              {product.rating.toFixed(1)} star
              {product.reviewCount ? ` • ${product.reviewCount} reviews` : ""}
            </span>
          ) : null}
        </div>

        <div style={{ marginTop: "auto" }}>
          <PriceDisplay product={product} />
        </div>
      </Link>

      <button
        type="button"
        className="pv-btn-primary"
        onClick={(e) => {
          e.preventDefault();
          addProduct(product);
          toast({
            body: `${product.name} added to cart successfully.`,
            endContent: <Badge label="Added" variant="success" />,
          });
        }}
        disabled={product.stockStatus === "out_of_stock"}
        style={{
          marginTop: "12px",
          width: "100%",
          opacity: product.stockStatus === "out_of_stock" ? 0.5 : 1,
        }}
      >
        Add to cart
      </button>
    </article>
  );
}

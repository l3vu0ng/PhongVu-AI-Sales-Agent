import React from "react";
import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import { searchDemoProducts } from "@/infrastructues/demoCatalog";
import type { Product } from "@/core/types";
import { ProductSlider } from "./ProductSlider";

interface ProductSectionProps {
  title: string;
  category: string;
}

export async function ProductSection({
  title,
  category,
}: ProductSectionProps) {
  let products: Product[] = [];
  try {
    products = await commerceAdapter.searchProducts({ category });
  } catch (error) {
    console.warn("Home product section using demo catalog fallback:", error);
  }

  if (products.length === 0) {
    products = searchDemoProducts({ category });
  }

  return (
    <section
      className="pv-container"
      style={{
        marginBottom: "32px",
        backgroundColor: "#fff",
        padding: "16px",
        borderRadius: "8px",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffefd5",
          padding: "12px 16px",
          borderRadius: "8px",
          marginBottom: "16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <h2
          className="pv-section-title"
          style={{ color: "#d71920", margin: 0 }}
        >
          {title}
        </h2>
        <a
          href={`/products?category=${category}`}
          style={{
            color: "#0065EE",
            textDecoration: "none",
            fontSize: "14px",
            fontWeight: 500,
          }}
        >
          View all &rarr;
        </a>
      </div>
      <ProductSlider products={products} />
    </section>
  );
}

import React, { Suspense } from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { HomeHero } from "@/components/home/HomeHero";
import { ProductSection } from "@/components/home/ProductSection";

export default function Home() {
  return (
    <StoreShell>
      <main
        style={{
          backgroundColor: "#f4f4f4",
          paddingBottom: "40px",
          paddingTop: "1px",
        }}
      >
        <HomeHero />

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Loading flash sale...
            </div>
          }
        >
          <ProductSection
            title="⚡ Flash Sale"
            category="Flash Sale"
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Loading featured laptops...
            </div>
          }
        >
          <ProductSection
            title="💻 Featured Laptops"
            category="Laptop"
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Loading desktop PCs...
            </div>
          }
        >
          <ProductSection
            title="🖧 Desktop PCs"
            category="PC - Máy tính bàn"
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Loading monitors...
            </div>
          }
        >
          <ProductSection
            title="🖥️ Monitors"
            category="Màn hình máy tính"
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Loading accessories...
            </div>
          }
        >
          <ProductSection
            title="🎧 Genuine Accessories"
            category="Phụ kiện"
          />
        </Suspense>
      </main>
    </StoreShell>
  );
}

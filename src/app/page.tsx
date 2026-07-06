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
              Đang tải Flash Sale...
            </div>
          }
        >
          <ProductSection
            title="⚡ Flash Sale"
            category="Flash Sale"
            limit={5}
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Đang tải Laptop Nổi Bật...
            </div>
          }
        >
          <ProductSection
            title="💻 Laptop Nổi Bật"
            category="Laptop"
            limit={5}
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Đang tải PC - Máy tính để bàn...
            </div>
          }
        >
          <ProductSection
            title="🖧 PC - Máy tính để bàn"
            category="PC - Máy tính bàn"
            limit={5}
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Đang tải Màn Hình Máy Tính...
            </div>
          }
        >
          <ProductSection
            title="🖥️ Màn Hình Máy Tính"
            category="Màn hình máy tính"
            limit={5}
          />
        </Suspense>

        <Suspense
          fallback={
            <div
              className="pv-container"
              style={{ padding: "20px", textAlign: "center" }}
            >
              Đang tải Phụ Kiện...
            </div>
          }
        >
          <ProductSection
            title="🎧 Phụ Kiện Chính Hãng"
            category="Phụ kiện"
            limit={5}
          />
        </Suspense>
      </main>
    </StoreShell>
  );
}

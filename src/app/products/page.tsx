import { Suspense } from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { ProductCatalog } from "@/components/products/ProductCatalog";
import { SkeletonGrid } from "@/components/ui/StateViews";

export const dynamic = "force-dynamic";

export default function ProductsPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <div className="page-heading">
          <span className="eyebrow">Danh mục sản phẩm</span>
          <h1>Sản phẩm theo danh mục</h1>
          <p>Tìm kiếm, lọc và thêm sản phẩm vào giỏ hàng trong một màn hình.</p>
        </div>
        <Suspense fallback={<SkeletonGrid />}>
          <ProductCatalog />
        </Suspense>
      </main>
    </StoreShell>
  );
}

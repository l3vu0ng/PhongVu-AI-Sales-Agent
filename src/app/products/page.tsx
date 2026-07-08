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
          <span className="eyebrow">Product catalog</span>
          <h1>Browse by category</h1>
          <p>
            Search, filter, compare, and add products to cart from one screen.
          </p>
        </div>
        <Suspense fallback={<SkeletonGrid />}>
          <ProductCatalog />
        </Suspense>
      </main>
    </StoreShell>
  );
}

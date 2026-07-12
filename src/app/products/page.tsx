import { Suspense } from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { ProductCatalog } from "@/components/products/ProductCatalog";
import { SkeletonGrid } from "@/components/ui/StateViews";

export const dynamic = "force-dynamic";

export default function ProductsPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <Suspense fallback={<SkeletonGrid />}>
          <ProductCatalog />
        </Suspense>
      </main>
    </StoreShell>
  );
}

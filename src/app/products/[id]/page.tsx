import { StoreShell } from "@/components/layout/StoreShell";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StoreShell>
      <main className="page-shell">
        <ProductDetailClient productId={id} />
      </main>
    </StoreShell>
  );
}

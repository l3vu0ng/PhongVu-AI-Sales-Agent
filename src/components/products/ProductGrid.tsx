import type { Product } from "@/core/types";
import { EmptyState } from "@/components/ui/StateViews";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) {
    return (
      <EmptyState
        title="No products found"
        text="Try a different keyword, category, or price filter to see more options."
      />
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

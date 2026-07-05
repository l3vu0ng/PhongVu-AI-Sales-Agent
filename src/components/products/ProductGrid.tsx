import type { Product } from "@/core/types";
import { EmptyState } from "@/components/ui/StateViews";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) {
    return (
      <EmptyState
        title="Không có sản phẩm phù hợp"
        text="Thử đổi từ khóa, danh mục hoặc bộ lọc giá để xem thêm lựa chọn."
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

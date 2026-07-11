import type { Product } from "@/core/types";
import { formatVnd } from "@/infrastructues/format";

export function PriceDisplay({ product }: { product: Product }) {
  const price = product.priceSale ?? product.priceOriginal;
  return (
    <div className="price-display">
      <strong>{formatVnd(price)}</strong>
      {product.priceSale ? (
        <span>{formatVnd(product.priceOriginal)}</span>
      ) : null}
    </div>
  );
}

import type { Product } from "@/core/types";
import { Badge } from "@/components/ui/Badge";

export function StockBadge({ status }: { status: Product["stockStatus"] }) {
  if (status === "in_stock") return <Badge tone="green">In stock</Badge>;
  if (status === "low_stock") return <Badge tone="blue">Low stock</Badge>;
  return <Badge tone="red">Out of stock</Badge>;
}

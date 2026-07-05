import type { Product } from "@/core/types";
import { Badge } from "@/components/ui/Badge";

export function StockBadge({ status }: { status: Product["stockStatus"] }) {
  if (status === "in_stock") return <Badge tone="green">Còn hàng</Badge>;
  if (status === "low_stock") return <Badge tone="blue">Sắp hết</Badge>;
  return <Badge tone="red">Hết hàng</Badge>;
}

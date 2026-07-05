import { StoreShell } from "@/components/layout/StoreShell";
import { CartView } from "@/components/cart/CartView";

export default function CartPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <div className="page-heading">
          <span className="eyebrow">Giỏ hàng</span>
          <h1>Giỏ hàng</h1>
          <p>Kiểm tra số lượng và tổng tiền trước khi checkout.</p>
        </div>
        <CartView />
      </main>
    </StoreShell>
  );
}

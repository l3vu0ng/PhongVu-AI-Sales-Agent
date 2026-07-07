import { StoreShell } from "@/components/layout/StoreShell";
import { CartView } from "@/components/cart/CartView";

export default function CartPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <div className="page-heading">
          <span className="eyebrow">Cart</span>
          <h1>Your cart</h1>
          <p>Review quantities and totals before moving to checkout.</p>
        </div>
        <CartView />
      </main>
    </StoreShell>
  );
}

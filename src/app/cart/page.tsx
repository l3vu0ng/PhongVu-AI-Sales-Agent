import { StoreShell } from "@/components/layout/StoreShell";
import { CartView } from "@/components/cart/CartView";

export default function CartPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <div className="page-heading">
          <h1>Your cart</h1>
        </div>
        <CartView />
      </main>
    </StoreShell>
  );
}

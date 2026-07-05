import { StoreShell } from "@/components/layout/StoreShell";
import { CheckoutView } from "@/components/checkout/CheckoutView";

export default function CheckoutPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <CheckoutView />
      </main>
    </StoreShell>
  );
}

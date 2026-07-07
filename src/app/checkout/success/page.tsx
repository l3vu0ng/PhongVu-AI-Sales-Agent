import { Suspense } from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { SuccessReceipt } from "@/components/checkout/SuccessReceipt";

export const dynamic = "force-dynamic";

export default function CheckoutSuccessPage() {
  return (
    <StoreShell>
      <main className="page-shell">
        <Suspense
          fallback={
            <section className="state-panel">
              <h1>Loading receipt</h1>
              <p>Please wait a moment.</p>
            </section>
          }
        >
          <SuccessReceipt />
        </Suspense>
      </main>
    </StoreShell>
  );
}

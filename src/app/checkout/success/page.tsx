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
              <h1>Đang tải biên nhận</h1>
              <p>Vui lòng chờ trong giây lát.</p>
            </section>
          }
        >
          <SuccessReceipt />
        </Suspense>
      </main>
    </StoreShell>
  );
}

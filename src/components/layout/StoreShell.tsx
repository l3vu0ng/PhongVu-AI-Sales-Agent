import type { ReactNode } from "react";
import { CartAddFeedback } from "./CartAddFeedback";
import { StoreFooter } from "./StoreFooter";
import { StoreHeader } from "./StoreHeader";

export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <>
      <StoreHeader />
      <CartAddFeedback />
      {children}
      <StoreFooter />
    </>
  );
}

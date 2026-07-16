"use client";

import { ReactNode } from "react";
import { CartSyncProvider } from "@/components/CartSyncProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      <CartSyncProvider />
      {children}
    </>
  );
}

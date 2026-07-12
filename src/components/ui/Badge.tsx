import type { ReactNode } from "react";

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "red" | "blue" | "green";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

import type { SessionPreferences } from "@/core/types";

export type CustomerPreferencePatch = {
  category?: string;
  preferredBrands?: string[];
  rejectedBrands?: string[];
  useCase?: string;
  budgetMax?: number;
};

export function mergeSessionPreferences(
  current: SessionPreferences | undefined,
  next: CustomerPreferencePatch,
): SessionPreferences {
  const categoryChanged = Boolean(
    current?.category &&
    next.category &&
    current.category.toLowerCase() !== next.category.toLowerCase(),
  );
  const base = categoryChanged ? undefined : current;

  return {
    ...base,
    category: next.category ?? base?.category,
    budgetMax: next.budgetMax ?? base?.budgetMax,
    useCase: next.useCase ?? base?.useCase,
    preferredBrands:
      next.preferredBrands && next.preferredBrands.length > 0
        ? next.preferredBrands
        : base?.preferredBrands,
    rejectedBrands:
      next.rejectedBrands && next.rejectedBrands.length > 0
        ? next.rejectedBrands
        : base?.rejectedBrands,
  };
}

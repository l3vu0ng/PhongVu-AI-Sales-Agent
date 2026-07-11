import type { SessionPreferences } from "@/core/types";
import {
  extractProductSearchCriteria,
  type ProductSearchCriteria,
  type ProductUseCase,
} from "@/server/agent/search/productCriteriaExtractor";
import { normalizeSearchText } from "@/server/agent/search/searchTextNormalizer";

const BROAD_INTENT_PATTERN =
  /\b(i want|want|need|looking for|look for|buy|purchase|get|muon mua|can|tim)\b/;

export type ExtractedCustomerCriteria = {
  category?: string;
  preferredBrands?: string[];
  rejectedBrands?: string[];
  useCase?: string;
  budgetMax?: number;
  needsBudgetAndUseCase: boolean;
  searchCriteria?: ProductSearchCriteria;
};

export function extractBudgetMax(message: string): number | undefined {
  return extractProductSearchCriteria(message).priceMax;
}

function bridgeUseCases(useCases: ProductUseCase[]): string | undefined {
  const mapped = useCases.flatMap((useCase) => {
    if (useCase === "programming") return ["coding"];
    if (useCase === "graphic_design") return ["design"];
    return [useCase];
  });

  return mapped.length ? Array.from(new Set(mapped)).join(", ") : undefined;
}

export function extractCustomerCriteria(
  message: string,
): ExtractedCustomerCriteria {
  const searchCriteria = extractProductSearchCriteria(message);
  const normalizedMessage = normalizeSearchText(message);
  const preferredBrands = searchCriteria.preferredBrands;
  const rejectedBrands = searchCriteria.rejectedBrands;
  const category = searchCriteria.category;

  return {
    category,
    preferredBrands: preferredBrands.length ? preferredBrands : undefined,
    rejectedBrands: rejectedBrands.length ? rejectedBrands : undefined,
    useCase: bridgeUseCases(searchCriteria.useCases),
    budgetMax: searchCriteria.priceMax,
    needsBudgetAndUseCase: Boolean(
      category && BROAD_INTENT_PATTERN.test(normalizedMessage),
    ),
    searchCriteria,
  };
}

export function mergeSessionPreferences(
  current: SessionPreferences | undefined,
  next: ExtractedCustomerCriteria,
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

export function buildRecommendationQuery(params: {
  rawQuery: string;
  preferences: SessionPreferences | undefined;
}): string {
  const parts = [
    params.preferences?.category,
    params.preferences?.preferredBrands?.join(" "),
    params.preferences?.rejectedBrands
      ?.map((brand) => `not ${brand}`)
      .join(" "),
    params.preferences?.useCase,
    params.rawQuery,
  ]
    .map((part) => part?.trim())
    .filter(Boolean);

  return Array.from(new Set(parts)).join(" ").trim();
}

export function needsBudgetAndUseCase(
  preferences: SessionPreferences | undefined,
  intentNeedsBudgetAndUseCase = false,
): boolean {
  if (!preferences?.category) {
    return false;
  }

  if (preferences.category.toLowerCase() === "monitor") {
    if (preferences.budgetMax && preferences.useCase) {
      return false;
    }
    return true;
  }

  if (preferences.budgetMax) {
    return false;
  }

  if (!intentNeedsBudgetAndUseCase && preferences.useCase) {
    return false;
  }

  return true;
}

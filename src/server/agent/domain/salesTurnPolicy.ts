import type { AgentSalesContext, SessionPreferences } from "@/core/types";
import type { Intent } from "./intent";

export type SalesPhase =
  | "opening"
  | "qualification"
  | "recommendation"
  | "consideration"
  | "conversion"
  | "checkout"
  | "recovery";

export type QualificationField =
  "budgetMax" | "useCase" | "category" | "preferredBrands";

export type SalesTurnDecision = {
  phase: SalesPhase;
  qualification: {
    requiredFields: QualificationField[];
    missingFields: QualificationField[];
  };
};

function mergedPreferencesForTurn(
  intent: Intent,
  current: SessionPreferences | undefined,
): SessionPreferences {
  if (intent.type !== "product_discovery" && intent.type !== "comparison") {
    return current ?? {};
  }

  return {
    ...current,
    category: intent.category ?? current?.category,
    budgetMax: intent.priceMax ?? current?.budgetMax,
    useCase: intent.useCase ?? current?.useCase,
    preferredBrands: intent.preferredBrands ?? current?.preferredBrands,
    rejectedBrands: intent.rejectedBrands ?? current?.rejectedBrands,
  };
}

function hasQualificationValue(
  preferences: SessionPreferences,
  field: QualificationField,
): boolean {
  const value = preferences[field];
  return Array.isArray(value) ? value.length > 0 : value !== undefined;
}

function resolveQualification(
  intent: Intent,
  context: AgentSalesContext | undefined,
): SalesTurnDecision["qualification"] {
  const pending = context?.pending;
  let requiredFields: QualificationField[] = [];

  if (
    pending?.kind === "collect_budget_use_case" ||
    pending?.kind === "clarify_product_match"
  ) {
    requiredFields = [...pending.missingFields];
  } else if (
    intent.type === "product_discovery" &&
    intent.needsBudgetAndUseCase
  ) {
    requiredFields = ["budgetMax", "useCase"];
  }

  const preferences = mergedPreferencesForTurn(intent, context?.preferences);
  return {
    requiredFields,
    missingFields: requiredFields.filter(
      (field) => !hasQualificationValue(preferences, field),
    ),
  };
}

function resolvePhase(params: {
  intent: Intent;
  context: AgentSalesContext | undefined;
  missingFields: QualificationField[];
}): SalesPhase {
  if (params.intent.type === "greeting") return "opening";
  if (params.intent.type === "checkout_boundary") return "checkout";
  if (params.intent.type === "handoff") return "recovery";
  if (params.intent.type === "cart_action") return "conversion";
  if (params.missingFields.length > 0) return "qualification";

  if (
    params.intent.type === "recommendation_followup" ||
    params.intent.type === "product_action" ||
    params.intent.type === "comparison" ||
    params.intent.type === "knowledge_search"
  ) {
    return "consideration";
  }

  if (params.context?.pending?.kind === "confirm_cart_action") {
    return "conversion";
  }

  return "recommendation";
}

export function evaluateSalesTurn(
  intent: Intent,
  context?: AgentSalesContext,
): SalesTurnDecision {
  const qualification = resolveQualification(intent, context);

  return {
    qualification,
    phase: resolvePhase({
      intent,
      context,
      missingFields: qualification.missingFields,
    }),
  };
}

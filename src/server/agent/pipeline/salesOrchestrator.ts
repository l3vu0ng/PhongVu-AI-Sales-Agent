import type { AgentSalesContext, SessionPreferences } from "@/core/types";

function formatCategory(category?: string): string {
  return category ? category.toLowerCase() : "product";
}

export function buildBudgetUseCaseQuestion(
  preferences: SessionPreferences | undefined,
): string {
  if (!preferences?.category) {
    return "What product type are you looking for, and what will you use it for?";
  }
  if (preferences.budgetMax && !preferences.useCase) {
    return `What is your main use for this ${formatCategory(preferences.category)}?`;
  }
  if (!preferences.budgetMax && preferences.useCase) {
    return `What is your budget for this ${formatCategory(preferences.category)}?`;
  }
  return `What is your budget and main use for this ${formatCategory(preferences?.category)}?`;
}

export function buildNoMatchQuestion(
  preferences: SessionPreferences | undefined,
): string {
  if (!preferences?.category) {
    return "What product type are you looking for, and what will you use it for?";
  }
  if (preferences.budgetMax && preferences.useCase) {
    return `I could not find a strong match. Do you prefer a brand for this ${formatCategory(preferences.category)}?`;
  }
  if (preferences.budgetMax) {
    return `Please share your main use or preferred brand for this ${formatCategory(preferences.category)}.`;
  }
  if (preferences.useCase) {
    return `Please share your budget or preferred brand for this ${formatCategory(preferences.category)}.`;
  }
  return `Please share your budget, main use, or preferred brand for this ${formatCategory(preferences.category)}.`;
}

export function nextFailureCount(
  context: AgentSalesContext | undefined,
): number {
  return (context?.failureCount ?? 0) + 1;
}

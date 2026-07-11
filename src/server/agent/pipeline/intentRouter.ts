import type { Intent } from "./types";
import type { ChatInput } from "@/server/agent/chatInput";
import { extractCustomerCriteria } from "./customerCriteria";
import { normalizeSearchText } from "@/server/agent/search/searchTextNormalizer";

function isGreeting(message: string): boolean {
  return /^(xin chao|chao|hi|hello|hey)\b/i.test(message.trim());
}

function extractProductId(message: string): string | undefined {
  return message.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
  )?.[0];
}

function wantsCartAction(message: string): boolean {
  return /(them|thêm|add).*(gio|giỏ|cart)/i.test(message);
}

function wantsComparison(message: string): boolean {
  return /(so sanh|so sánh|compare)/i.test(message);
}

function wantsRecommendationFollowup(message: string): boolean {
  const normalized = normalizeSearchText(message);
  const shortAffirmatives = new Set([
    "co",
    "vang",
    "ok",
    "okay",
    "yes",
    "duoc",
    "dung roi",
    "uh",
    "uhm",
  ]);

  if (shortAffirmatives.has(normalized)) {
    return true;
  }

  return /\b(xem them|them thong tin|chi tiet|details|more info)\b/.test(
    normalized,
  );
}

function extractRecommendationSelectedIndex(
  message: string,
): number | undefined {
  const normalized = normalizeSearchText(message);
  const numberedProduct = normalized.match(
    /\b(?:san pham|sp|mau|option|lua chon)\s*(?:so|thu)?\s*([1-9])\b/,
  );
  if (numberedProduct?.[1]) {
    return Number(numberedProduct[1]) - 1;
  }

  if (
    /\b(?:san pham|sp|mau|option|lua chon)\s*(?:thu\s*)?(hai|2)\b/.test(
      normalized,
    )
  ) {
    return 1;
  }
  if (
    /\b(?:san pham|sp|mau|option|lua chon)\s*(?:thu\s*)?(ba|3)\b/.test(
      normalized,
    )
  ) {
    return 2;
  }
  if (
    /\b(?:san pham|sp|mau|option|lua chon)\s*(?:thu\s*)?(nhat|dau|1)\b/.test(
      normalized,
    )
  ) {
    return 0;
  }

  return undefined;
}

export function routeIntent(message: string): Intent {
  const trimmed = message.trim();

  if (!trimmed) {
    return { type: "greeting", message: "" };
  }

  if (isGreeting(trimmed)) {
    return { type: "greeting", message: trimmed };
  }

  const productId = extractProductId(trimmed);
  if (wantsCartAction(trimmed) && productId) {
    return {
      type: "cart_action",
      action: "add_to_cart",
      productId,
      quantity: 1,
    };
  }

  const selectedIndex = extractRecommendationSelectedIndex(trimmed);
  if (wantsRecommendationFollowup(trimmed) || selectedIndex !== undefined) {
    return {
      type: "recommendation_followup",
      query: trimmed,
      action: "show_more_details",
      selectedIndex,
    };
  }

  const criteria = extractCustomerCriteria(trimmed);
  if (wantsComparison(trimmed)) {
    return {
      type: "comparison",
      query: trimmed,
      priceMax: criteria.budgetMax,
      category: criteria.category,
      preferredBrands: criteria.preferredBrands,
      rejectedBrands: criteria.rejectedBrands,
      useCase: criteria.useCase,
      searchCriteria: criteria.searchCriteria,
    };
  }

  return {
    type: "product_discovery",
    query: trimmed,
    priceMax: criteria.budgetMax,
    category: criteria.category,
    preferredBrands: criteria.preferredBrands,
    rejectedBrands: criteria.rejectedBrands,
    useCase: criteria.useCase,
    searchCriteria: criteria.searchCriteria,
    needsBudgetAndUseCase: criteria.needsBudgetAndUseCase,
  };
}

export function routeChatIntent(input: ChatInput): Intent {
  const message = input.message?.trim() ?? "";

  if (input.attachmentId) {
    const criteria = extractCustomerCriteria(message);
    return {
      type: "visual_product_discovery",
      attachmentId: input.attachmentId,
      query: message || undefined,
      priceMax: criteria.budgetMax,
      category: criteria.category,
      preferredBrands: criteria.preferredBrands,
      rejectedBrands: criteria.rejectedBrands,
      useCase: criteria.useCase,
      searchCriteria: criteria.searchCriteria,
    };
  }

  return routeIntent(message);
}

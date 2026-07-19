import type { Intent } from "./types";
import type { ChatInput } from "@/server/agent/chatInput";
import { extractCustomerCriteria } from "./customerCriteria";
import { normalizeSearchText } from "@/server/agent/search/searchTextNormalizer";

function isGreeting(message: string): boolean {
  return /^(xin chao|chao|hi|hello|hey)\b/i.test(message.trim());
}

function wantsHumanSupport(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(nhan vien|tu van vien|nguoi that|human|live agent|salesperson)\b/.test(
    normalized,
  );
}

function wantsKnowledgeSearch(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(bao hanh|warranty|doi tra|return policy|chinh sach|tra gop|installment|giao hang|shipping|sua chua|repair|after sales|review|danh gia|tren mang)\b/.test(
    normalized,
  );
}

function isOutOfScope(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(thoi tiet|weather|chuyen cuoi|joke|ke truyen|tu van y te|medical advice|tu van phap ly|legal advice|crypto|chung khoan)\b/.test(
    normalized,
  );
}

function extractProductId(message: string): string | undefined {
  return message.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
  )?.[0];
}

function wantsAddToCart(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /(them|add).*(gio|cart)/i.test(normalized);
}

function wantsRemoveFromCart(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /(xoa|bo|remove|delete).*(gio|cart)/i.test(normalized);
}

function refersToCurrentProduct(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(this one|this product|current product|it|cai nay|san pham nay)\b/.test(
    normalized,
  );
}

function wantsAgentToHandleCheckoutData(message: string): boolean {
  const normalized = normalizeSearchText(message);
  const asksToFillOrSubmit =
    /\b(fill|enter|submit|place order|checkout|pay)\b/.test(normalized);
  const mentionsPrivateCheckoutData =
    /\b(shipping|address|payment|card|phone|name|checkout)\b/.test(normalized);
  return asksToFillOrSubmit && mentionsPrivateCheckoutData;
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

function wantsOpenAllProducts(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(open|mo|mở|xem)\b.*\b(all|tat ca|tất cả|3|ba)\b.*\b(product|products|san pham|sản phẩm|mau|mẫu)\b/.test(
    normalized,
  );
}

function wantsStockCheck(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(stock|ton kho|con hang|available|availability)\b/.test(normalized);
}

function wantsPriceCheck(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(price|gia)\b/.test(normalized);
}

function wantsPromotionCheck(message: string): boolean {
  const normalized = normalizeSearchText(message);
  return /\b(promotion|promotions|promo|khuyen mai|discount|sale)\b/.test(
    normalized,
  );
}

function extractRecommendationSelectedIndex(
  message: string,
): number | undefined {
  const normalized = normalizeSearchText(message);
  const numberedProduct = normalized.match(
    /\b(?:san pham|sp|mau|option|lua chon|product)\s*(?:so|thu|number)?\s*([1-9])\b/,
  );
  if (numberedProduct?.[1]) {
    return Number(numberedProduct[1]) - 1;
  }

  if (
    /\b(?:san pham|sp|mau|option|lua chon|product)\s*(?:thu\s*)?(hai|second|two|2)\b/.test(
      normalized,
    )
  ) {
    return 1;
  }
  if (
    /\b(?:san pham|sp|mau|option|lua chon|product)\s*(?:thu\s*)?(ba|third|three|3)\b/.test(
      normalized,
    )
  ) {
    return 2;
  }
  if (
    /\b(?:san pham|sp|mau|option|lua chon|product)\s*(?:thu\s*)?(nhat|dau|first|one|1)\b/.test(
      normalized,
    )
  ) {
    return 0;
  }

  return undefined;
}

export function routeIntent(
  message: string,
  currentProductId?: string,
): Intent {
  const trimmed = message.trim();

  if (!trimmed) {
    return { type: "greeting", message: "" };
  }

  if (isGreeting(trimmed)) {
    return { type: "greeting", message: trimmed };
  }

  if (wantsHumanSupport(trimmed)) {
    return { type: "handoff", reason: "customer_requested", query: trimmed };
  }

  if (isOutOfScope(trimmed)) {
    return { type: "handoff", reason: "out_of_scope", query: trimmed };
  }

  if (wantsAgentToHandleCheckoutData(trimmed)) {
    return { type: "checkout_boundary", query: trimmed };
  }

  if (wantsKnowledgeSearch(trimmed)) {
    return { type: "knowledge_search", query: trimmed };
  }

  const productId =
    extractProductId(trimmed) ??
    (currentProductId && refersToCurrentProduct(trimmed)
      ? currentProductId
      : undefined);
  const selectedIndex = extractRecommendationSelectedIndex(trimmed);
  if (wantsAddToCart(trimmed) && (productId || selectedIndex !== undefined)) {
    return {
      type: "cart_action",
      action: "add_to_cart",
      productId,
      selectedIndex,
      quantity: 1,
    };
  }

  if (
    wantsRemoveFromCart(trimmed) &&
    (productId || selectedIndex !== undefined)
  ) {
    return {
      type: "cart_action",
      action: "remove_from_cart",
      productId,
      selectedIndex,
      quantity: 1,
    };
  }

  if (wantsAddToCart(trimmed) || wantsRemoveFromCart(trimmed)) {
    return {
      type: "cart_action",
      action: wantsRemoveFromCart(trimmed) ? "remove_from_cart" : "add_to_cart",
      quantity: 1,
    };
  }

  if (wantsOpenAllProducts(trimmed)) {
    return {
      type: "product_action",
      query: trimmed,
      action: "open_all_products",
    };
  }

  if (
    /\b(open|mo|mở|xem)\b/i.test(normalizeSearchText(trimmed)) &&
    selectedIndex !== undefined
  ) {
    return {
      type: "product_action",
      query: trimmed,
      action: "open_product_detail",
      selectedIndex,
    };
  }

  if (selectedIndex !== undefined && wantsStockCheck(trimmed)) {
    return {
      type: "product_action",
      query: trimmed,
      action: "check_stock",
      selectedIndex,
    };
  }

  if (selectedIndex !== undefined && wantsPriceCheck(trimmed)) {
    return {
      type: "product_action",
      query: trimmed,
      action: "check_price",
      selectedIndex,
    };
  }

  if (selectedIndex !== undefined && wantsPromotionCheck(trimmed)) {
    return {
      type: "product_action",
      query: trimmed,
      action: "check_promotions",
      selectedIndex,
    };
  }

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

  return routeIntent(message, input.currentProductId);
}

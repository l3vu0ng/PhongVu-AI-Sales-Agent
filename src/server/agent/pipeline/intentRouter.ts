import type { Intent } from "./types";
import type { ChatInput } from "@/server/agent/chatInput";

function isGreeting(message: string): boolean {
  return /^(xin chao|chao|hi|hello|hey)\b/i.test(message.trim());
}

function extractPriceMax(message: string): number | undefined {
  const millionMatch = message.match(
    /(\d+(?:[.,]\d+)?)\s*(trieu|triệu|m|million)/i,
  );
  if (millionMatch?.[1]) {
    return Math.round(Number(millionMatch[1].replace(",", ".")) * 1_000_000);
  }

  const vndMatch = message.match(/(?:duoi|dưới|under)\s*(\d{7,})/i);
  return vndMatch?.[1] ? Number(vndMatch[1]) : undefined;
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

  const priceMax = extractPriceMax(trimmed);
  if (wantsComparison(trimmed)) {
    return {
      type: "comparison",
      query: trimmed,
      priceMax,
    };
  }

  return {
    type: "product_discovery",
    query: trimmed,
    priceMax,
  };
}

export function routeChatIntent(input: ChatInput): Intent {
  const message = input.message?.trim() ?? "";

  if (input.attachmentId) {
    return {
      type: "visual_product_discovery",
      attachmentId: input.attachmentId,
      query: message || undefined,
      priceMax: message ? extractPriceMax(message) : undefined,
    };
  }

  return routeIntent(message);
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  subcategory?: string;
  priceOriginal: number;
  priceSale?: number;
  installmentAvailable: boolean;
  specs: Record<string, unknown>;
  imageUrls: string[];
  rating?: number;
  reviewCount?: number;
  warrantyMonths?: number;
  warrantyDetails?: string;
  warrantyPolicyCode?: string;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  sourceUrl?: string;
  dataVersion: string;
  lastSeenAt: Date;
  confidence: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Promotion {
  id: string;
  title: string;
  description?: string;
  discountType: "percentage" | "fixed" | "bundle";
  discountValue: number;
  productIds?: string[];
  category?: string;
  startDate?: Date;
  endDate?: Date;
  isActive: boolean;
}

export type EventType =
  | "product_view"
  | "comparison"
  | "add_to_cart"
  | "checkout"
  | "purchase"
  | "chat_start"
  | "chat_end"
  | "agent_action"
  | "handoff";

export interface Event {
  id: string;
  sessionId: string;
  eventType: EventType;
  productId?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export interface CartItem {
  id: string;
  sessionId: string;
  productId: string;
  quantity: number;
  addedAt: Date;
}

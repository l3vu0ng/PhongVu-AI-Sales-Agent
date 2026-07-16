import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AgentSalesContext,
  CartItem,
  Conversation,
  ConversationMessage,
  CreateOrderInput,
  CreateOrderItemInput,
  CreatePaymentInput,
  CreateWarrantyInput,
  Event,
  Order,
  OrderConfirmation,
  OrderItem,
  Payment,
  PaymentMethod,
  Product,
  Promotion,
  StoredPaymentProvider,
  Warranty,
  WarrantyPolicy,
} from "@/core/types";
import type {
  UploadedImageAttachment,
  UploadedImageAttachmentStatus,
} from "@/server/agent/image-search/types";
import type { ProductSearchParams } from "@/server/agent/search/productSearchCriteria";
import { isSupabaseConfigured, supabase } from "@/infrastructues/supabase";

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  category: string;
  subcategory: string | null;
  price_original: number | string;
  price_sale: number | string | null;
  installment_available: boolean | null;
  specs: Record<string, unknown> | null;
  description: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  rating: number | string | null;
  review_count: number | null;
  warranty_months: number | null;
  warranty_details: string | null;
  stock_status: Product["stockStatus"] | null;
  source_url: string | null;
  data_version: string | null;
  last_seen_at: string | null;
  confidence: number | string | null;
  url: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type PromotionRow = {
  id: string;
  title: string;
  description: string | null;
  discount_type: Promotion["discountType"];
  discount_value: number | string | null;
  product_ids: string[] | null;
  category: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean | null;
};

type CartItemRow = {
  id: string;
  session_id: string;
  product_id: string;
  quantity: number | null;
  added_at: string | null;
};

type EventRow = {
  id: string;
  session_id: string;
  event_type: Event["eventType"];
  product_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string | null;
};

type ConversationRow = {
  id: string;
  session_id: string;
  user_id: string | null;
  messages: ConversationMessage[] | null;
  agent_context: AgentSalesContext | null;
  summary: string | null;
  resolution_type: Conversation["resolutionType"] | null;
  inquiry_category: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type ConversationAttachmentRow = {
  id: string;
  conversation_id: string;
  session_id: string;
  storage_bucket: string;
  storage_path: string;
  original_file_name: string | null;
  content_type: string;
  byte_size: number;
  width: number | null;
  height: number | null;
  sha256: string | null;
  status: UploadedImageAttachmentStatus;
  analysis: Record<string, unknown> | null;
  expires_at: string | null;
  deleted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type OrderRow = {
  id: string;
  session_id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_address: string;
  subtotal: number | string;
  status: Order["status"];
  created_at: string | null;
  updated_at: string | null;
};

type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number | null;
  unit_price: number | string;
  product_snapshot: Product;
  created_at: string | null;
};

type PaymentRow = {
  id: string;
  order_id: string;
  provider: StoredPaymentProvider;
  amount: number | string;
  status: Payment["status"];
  mock_transaction_id: string;
  created_at: string | null;
};

type WarrantyRow = {
  id: string;
  order_id: string;
  product_id: string;
  serial_number: string;
  customer_phone: string;
  status: Warranty["status"];
  service_center: string | null;
  issue_description: string | null;
  has_phongvu_care: boolean | null;
  expected_return_date: string | null;
  repair_cost: number | string | null;
  created_at: string | null;
  updated_at: string | null;
};

type WarrantyPolicyRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  duration_months: number;
  exchange_policy: string | null;
  terms_and_conditions: string | null;
  created_at: string | null;
  updated_at: string | null;
};

function toNumber(
  value: number | string | null | undefined,
  fallback = 0,
): number {
  if (value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toDate(value: string | null | undefined): Date {
  return value ? new Date(value) : new Date(0);
}

function sanitizePostgrestSearchTerm(value: string): string {
  return value
    .trim()
    .replace(/[%,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function mapProduct(row: ProductRow): Product {
  const imageUrls = row.image_urls?.length
    ? row.image_urls
    : row.image_url
      ? [row.image_url]
      : [];

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    brand: row.brand ?? "Unknown",
    category: row.category,
    subcategory: row.subcategory ?? undefined,
    priceOriginal: toNumber(row.price_original),
    priceSale: row.price_sale === null ? undefined : toNumber(row.price_sale),
    installmentAvailable: row.installment_available ?? false,
    specs: row.specs ?? {},
    description: row.description ?? undefined,
    imageUrls,
    rating: row.rating === null ? undefined : toNumber(row.rating),
    reviewCount: row.review_count ?? undefined,
    warrantyMonths: row.warranty_months ?? undefined,
    warrantyDetails: row.warranty_details ?? undefined,
    stockStatus: row.stock_status ?? "out_of_stock",
    sourceUrl: row.source_url ?? row.url ?? undefined,
    dataVersion: row.data_version ?? "unknown",
    lastSeenAt: toDate(row.last_seen_at ?? row.updated_at),
    confidence: toNumber(row.confidence, 0),
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mapPromotion(row: PromotionRow): Promotion {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    discountType: row.discount_type,
    discountValue: toNumber(row.discount_value),
    productIds: row.product_ids ?? undefined,
    category: row.category ?? undefined,
    startDate: row.start_date ? new Date(row.start_date) : undefined,
    endDate: row.end_date ? new Date(row.end_date) : undefined,
    isActive: row.is_active ?? false,
  };
}

function mapCartItem(row: CartItemRow): CartItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    productId: row.product_id,
    quantity: row.quantity ?? 1,
    addedAt: toDate(row.added_at),
  };
}

function mapEvent(row: EventRow): Event {
  return {
    id: row.id,
    sessionId: row.session_id,
    eventType: row.event_type,
    productId: row.product_id ?? undefined,
    metadata: row.metadata ?? {},
    createdAt: toDate(row.created_at),
  };
}

function mapConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id ?? undefined,
    messages: row.messages ?? [],
    agentContext: row.agent_context ?? {},
    summary: row.summary ?? undefined,
    resolutionType: row.resolution_type ?? undefined,
    inquiryCategory: row.inquiry_category ?? undefined,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mergeAgentSalesContext(
  current: AgentSalesContext | undefined,
  patch: AgentSalesContext,
): AgentSalesContext {
  return {
    ...current,
    ...patch,
    preferences: {
      ...(current?.preferences ?? {}),
      ...(patch.preferences ?? {}),
    },
    pending: "pending" in patch ? patch.pending : current?.pending,
    lastRecommendation:
      "lastRecommendation" in patch
        ? patch.lastRecommendation
        : current?.lastRecommendation,
    failureCount:
      "failureCount" in patch ? patch.failureCount : current?.failureCount,
  };
}

function mapConversationAttachment(
  row: ConversationAttachmentRow,
): UploadedImageAttachment {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    sessionId: row.session_id,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
    originalFileName: row.original_file_name ?? undefined,
    contentType: row.content_type,
    byteSize: row.byte_size,
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    sha256: row.sha256 ?? undefined,
    status: row.status,
    analysis: row.analysis ?? undefined,
    expiresAt: toDate(row.expires_at),
    deletedAt: row.deleted_at ? new Date(row.deleted_at) : undefined,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    sessionId: row.session_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email ?? undefined,
    customerPhone: row.customer_phone ?? undefined,
    shippingAddress: row.shipping_address,
    subtotal: toNumber(row.subtotal),
    status: row.status,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    quantity: row.quantity ?? 1,
    unitPrice: toNumber(row.unit_price),
    productSnapshot: row.product_snapshot,
    createdAt: toDate(row.created_at),
  };
}

function normalizePaymentProvider(
  provider: StoredPaymentProvider,
): PaymentMethod {
  if (provider === "mock_card") return "card";
  if (provider === "mock_bank_transfer") return "bank_transfer";
  if (provider === "mock_cod") return "cod";
  return provider;
}

function toStoredPaymentProvider(
  provider: PaymentMethod,
): StoredPaymentProvider {
  if (provider === "card") return "mock_card";
  if (provider === "bank_transfer") return "mock_bank_transfer";
  return "mock_cod";
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    orderId: row.order_id,
    provider: normalizePaymentProvider(row.provider),
    amount: toNumber(row.amount),
    status: row.status,
    transactionId: row.mock_transaction_id,
    createdAt: toDate(row.created_at),
  };
}

function mapWarranty(row: WarrantyRow): Warranty {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    serialNumber: row.serial_number,
    customerPhone: row.customer_phone,
    status: row.status,
    serviceCenter: row.service_center ?? undefined,
    issueDescription: row.issue_description ?? undefined,
    hasPhongvuCare: row.has_phongvu_care ?? false,
    expectedReturnDate: row.expected_return_date
      ? new Date(row.expected_return_date)
      : undefined,
    repairCost:
      row.repair_cost === null ? undefined : toNumber(row.repair_cost),
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function mapWarrantyPolicy(row: WarrantyPolicyRow): WarrantyPolicy {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? undefined,
    durationMonths: row.duration_months,
    exchangePolicy: row.exchange_policy ?? undefined,
    termsAndConditions: row.terms_and_conditions ?? undefined,
    createdAt: toDate(row.created_at),
    updatedAt: toDate(row.updated_at),
  };
}

function assertSupabaseConfigured(client: SupabaseClient) {
  if (!client) {
    throw new Error("Supabase client is required");
  }
}

function assertSupabaseRuntimeConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase environment is required");
  }
}

export interface CommerceAdapter {
  searchProducts: (params?: ProductSearchParams) => Promise<Product[]>;
  getProductById: (productId: string) => Promise<Product | null>;
  checkProductStock: (
    productId: string,
  ) => Promise<{ stockStatus: Product["stockStatus"]; lastUpdated: Date }>;
  checkProductPrice: (productId: string) => Promise<{
    originalPrice: number;
    salePrice?: number;
    lastUpdated: Date;
  } | null>;
  getActivePromotions: (params?: {
    productId?: string;
    category?: string;
  }) => Promise<Promotion[]>;
  getCartBySession: (sessionId: string) => Promise<CartItem[]>;
  addToCart: (params: {
    sessionId: string;
    productId: string;
    quantity: number;
  }) => Promise<CartItem>;
  removeFromCart: (params: {
    sessionId: string;
    productId: string;
  }) => Promise<{ productId: string; removed: boolean }>;
  recordEvent: (event: Omit<Event, "id" | "createdAt">) => Promise<Event>;
  getEventsBySession: (sessionId: string) => Promise<Event[]>;
  getOrCreateConversation: (sessionId: string) => Promise<Conversation>;
  getConversationContext: (sessionId: string) => Promise<AgentSalesContext>;
  updateConversationContext: (
    sessionId: string,
    patch: AgentSalesContext,
  ) => Promise<Conversation>;
  addMessage: (params: {
    conversationId: string;
    message: Omit<ConversationMessage, "id" | "timestamp">;
  }) => Promise<Conversation>;
  createConversationAttachment: (params: {
    conversationId: string;
    sessionId: string;
    storageBucket: string;
    storagePath: string;
    originalFileName?: string;
    contentType: string;
    byteSize: number;
    width?: number;
    height?: number;
    sha256?: string;
    expiresAt?: Date;
  }) => Promise<UploadedImageAttachment>;
  getConversationAttachment: (
    attachmentId: string,
  ) => Promise<UploadedImageAttachment | null>;
  markConversationAttachmentStatus: (params: {
    attachmentId: string;
    status: UploadedImageAttachmentStatus;
    analysis?: Record<string, unknown>;
    deletedAt?: Date;
  }) => Promise<UploadedImageAttachment>;
  uploadConversationAttachment: (params: {
    bucket: string;
    path: string;
    file: ArrayBuffer | Uint8Array;
    contentType: string;
  }) => Promise<void>;
  createAttachmentSignedUrl: (params: {
    bucket: string;
    path: string;
    expiresInSeconds: number;
  }) => Promise<string>;
  deleteExpiredConversationAttachments: (
    now?: Date,
  ) => Promise<UploadedImageAttachment[]>;
  createOrder: (input: CreateOrderInput) => Promise<Order>;
  createOrderItems: (
    orderId: string,
    items: CreateOrderItemInput[],
  ) => Promise<OrderItem[]>;
  createPayment: (input: CreatePaymentInput) => Promise<Payment>;
  getOrderConfirmation: (orderId: string) => Promise<OrderConfirmation | null>;
  createWarrantyTicket: (input: CreateWarrantyInput) => Promise<Warranty>;
  getWarrantyBySerial: (serialNumber: string) => Promise<Warranty | null>;
  getWarrantyPolicies: () => Promise<WarrantyPolicy[]>;
  getWarrantyPolicyByCode: (code: string) => Promise<WarrantyPolicy | null>;
}

export function createSupabaseCommerceAdapter(
  client: SupabaseClient,
): CommerceAdapter {
  assertSupabaseConfigured(client);

  return {
    async searchProducts(params: ProductSearchParams = {}) {
      assertSupabaseRuntimeConfigured();
      const limitVal = params.limit ?? 1000;
      let query = client.from("products").select("*").limit(limitVal);

      if (params.category) query = query.eq("category", params.category);
      if (params.brand) query = query.ilike("brand", params.brand);
      if (params.excludedBrands?.length) {
        for (const brand of params.excludedBrands) {
          query = query.neq("brand", brand);
        }
      }
      if (params.priceMin !== undefined)
        query = query.gte("price_sale", params.priceMin);
      if (params.priceMax !== undefined)
        query = query.lte("price_sale", params.priceMax);
      if (params.query?.trim()) {
        const escaped = sanitizePostgrestSearchTerm(params.query);
        if (escaped) {
          query = query.or(
            `name.ilike.%${escaped}%,brand.ilike.%${escaped}%,category.ilike.%${escaped}%`,
          );
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      return ((data ?? []) as ProductRow[]).map(mapProduct);
    },

    async getProductById(productId) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("products")
        .select("*")
        .eq("id", productId)
        .maybeSingle();
      if (error) throw error;
      return data ? mapProduct(data as ProductRow) : null;
    },

    async checkProductStock(productId) {
      const product = await this.getProductById(productId);
      return {
        stockStatus: product?.stockStatus ?? "out_of_stock",
        lastUpdated: product?.lastSeenAt ?? new Date(0),
      };
    },

    async checkProductPrice(productId) {
      const product = await this.getProductById(productId);
      if (!product) return null;
      return {
        originalPrice: product.priceOriginal,
        salePrice: product.priceSale,
        lastUpdated: product.lastSeenAt,
      };
    },

    async getActivePromotions(params = {}) {
      let query = client.from("promotions").select("*").eq("is_active", true);
      const now = new Date().toISOString();
      query = query.or(`end_date.is.null,end_date.gte.${now}`);

      if (params.category) {
        query = query.or(`category.is.null,category.eq.${params.category}`);
      }

      const { data, error } = await query;
      if (error) throw error;
      const promotions = ((data ?? []) as PromotionRow[]).map(mapPromotion);

      if (!params.productId) return promotions;
      return promotions.filter(
        (promotion) =>
          !promotion.productIds?.length ||
          promotion.productIds.includes(params.productId as string),
      );
    },

    async getCartBySession(sessionId) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("cart_items")
        .select("*")
        .eq("session_id", sessionId);
      if (error) throw error;
      return ((data ?? []) as CartItemRow[]).map(mapCartItem);
    },

    async addToCart(params) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("cart_items")
        .insert({
          session_id: params.sessionId,
          product_id: params.productId,
          quantity: params.quantity,
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapCartItem(data as CartItemRow);
    },

    async removeFromCart(params: { sessionId: string; productId: string }) {
      assertSupabaseRuntimeConfigured();
      const { error } = await client
        .from("cart_items")
        .delete()
        .eq("session_id", params.sessionId)
        .eq("product_id", params.productId);
      if (error) throw error;
      return { productId: params.productId, removed: true };
    },

    async recordEvent(event) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("events")
        .insert({
          session_id: event.sessionId,
          event_type: event.eventType,
          product_id: event.productId,
          metadata: event.metadata,
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapEvent(data as EventRow);
    },

    async getEventsBySession(sessionId) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("events")
        .select("*")
        .eq("session_id", sessionId);
      if (error) throw error;
      return ((data ?? []) as EventRow[]).map(mapEvent);
    },

    async getOrCreateConversation(sessionId) {
      assertSupabaseRuntimeConfigured();
      const existing = await client
        .from("conversations")
        .select("*")
        .eq("session_id", sessionId)
        .maybeSingle();
      if (existing.error) throw existing.error;
      if (existing.data) {
        const row = existing.data as ConversationRow;

        // TTL Check: Reset conversation if older than 2 hours
        const timestampStr = row.updated_at || row.created_at;
        const lastUpdated = timestampStr ? new Date(timestampStr) : null;
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

        if (lastUpdated && lastUpdated < twoHoursAgo) {
          const { data: updated, error: updateError } = await client
            .from("conversations")
            .update({
              messages: [],
              agent_context: {},
              updated_at: new Date().toISOString(),
            })
            .eq("id", row.id)
            .select("*")
            .single();

          if (updateError) throw updateError;
          return mapConversation(updated as ConversationRow);
        }

        return mapConversation(row);
      }

      const { data, error } = await client
        .from("conversations")
        .insert({
          id: crypto.randomUUID(),
          session_id: sessionId,
          messages: [],
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapConversation(data as ConversationRow);
    },

    async getConversationContext(sessionId) {
      const conversation = await this.getOrCreateConversation(sessionId);
      return conversation.agentContext ?? {};
    },

    async updateConversationContext(sessionId, patch) {
      assertSupabaseRuntimeConfigured();
      const conversation = await this.getOrCreateConversation(sessionId);
      const nextContext = mergeAgentSalesContext(
        conversation.agentContext,
        patch,
      );

      const { data, error } = await client
        .from("conversations")
        .update({
          agent_context: nextContext,
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversation.id)
        .select("*")
        .single();
      if (error) throw error;
      return mapConversation(data as ConversationRow);
    },

    async addMessage({ conversationId, message }) {
      assertSupabaseRuntimeConfigured();
      const current = await client
        .from("conversations")
        .select("*")
        .eq("id", conversationId)
        .maybeSingle();
      if (current.error) throw current.error;
      if (!current.data) throw new Error("Conversation not found");

      const conversation = mapConversation(current.data as ConversationRow);
      const nextMessage: ConversationMessage = {
        id: crypto.randomUUID(),
        ...message,
        timestamp: new Date(),
      };

      const { data, error } = await client
        .from("conversations")
        .update({
          messages: [...conversation.messages, nextMessage],
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversationId)
        .select("*")
        .single();
      if (error) throw error;
      return mapConversation(data as ConversationRow);
    },

    async createConversationAttachment(params) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("conversation_attachments")
        .insert({
          conversation_id: params.conversationId,
          session_id: params.sessionId,
          storage_bucket: params.storageBucket,
          storage_path: params.storagePath,
          original_file_name: params.originalFileName,
          content_type: params.contentType,
          byte_size: params.byteSize,
          width: params.width,
          height: params.height,
          sha256: params.sha256,
          expires_at: params.expiresAt?.toISOString(),
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapConversationAttachment(data as ConversationAttachmentRow);
    },

    async getConversationAttachment(attachmentId) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("conversation_attachments")
        .select("*")
        .eq("id", attachmentId)
        .is("deleted_at", null)
        .maybeSingle();
      if (error) throw error;
      return data
        ? mapConversationAttachment(data as ConversationAttachmentRow)
        : null;
    },

    async markConversationAttachmentStatus({
      attachmentId,
      status,
      analysis,
      deletedAt,
    }) {
      assertSupabaseRuntimeConfigured();
      const nextUpdate: {
        status: UploadedImageAttachmentStatus;
        updated_at: string;
        analysis?: Record<string, unknown>;
        deleted_at?: string;
      } = {
        status,
        updated_at: new Date().toISOString(),
      };

      if (analysis) {
        nextUpdate.analysis = analysis;
      }
      if (deletedAt) {
        nextUpdate.deleted_at = deletedAt.toISOString();
      }

      const { data, error } = await client
        .from("conversation_attachments")
        .update(nextUpdate)
        .eq("id", attachmentId)
        .select("*")
        .single();
      if (error) throw error;
      return mapConversationAttachment(data as ConversationAttachmentRow);
    },

    async uploadConversationAttachment({ bucket, path, file, contentType }) {
      assertSupabaseRuntimeConfigured();
      try {
        const { error } = await client.storage.from(bucket).upload(path, file, {
          contentType,
          upsert: false,
        });
        if (error) throw error;
      } catch (err) {
        const storageError = err as Record<string, unknown> & {
          message?: string;
          status?: number;
          statusCode?: string;
        };
        const isBucketNotFound =
          storageError?.message === "Bucket not found" ||
          (storageError?.status === 400 &&
            storageError?.statusCode === "404") ||
          (storageError?.message &&
            storageError.message.toLowerCase().includes("bucket not found"));

        if (isBucketNotFound) {
          const { error: createError } = await client.storage.createBucket(
            bucket,
            {
              public: false,
            },
          );
          if (createError) throw createError;

          const { error: retryError } = await client.storage
            .from(bucket)
            .upload(path, file, {
              contentType,
              upsert: false,
            });
          if (retryError) throw retryError;
        } else {
          throw err;
        }
      }
    },

    async createAttachmentSignedUrl({ bucket, path, expiresInSeconds }) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrl(path, expiresInSeconds);
      if (error) throw error;
      if (!data?.signedUrl) {
        throw new Error("Failed to create signed URL");
      }
      return data.signedUrl;
    },

    async deleteExpiredConversationAttachments(now = new Date()) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("conversation_attachments")
        .select("*")
        .lte("expires_at", now.toISOString())
        .is("deleted_at", null);
      if (error) throw error;

      const attachments = ((data ?? []) as ConversationAttachmentRow[]).map(
        mapConversationAttachment,
      );
      if (!attachments.length) {
        return [];
      }

      const storagePathsByBucket = new Map<string, string[]>();
      for (const attachment of attachments) {
        const current =
          storagePathsByBucket.get(attachment.storageBucket) ?? [];
        current.push(attachment.storagePath);
        storagePathsByBucket.set(attachment.storageBucket, current);
      }

      for (const [bucket, paths] of storagePathsByBucket.entries()) {
        const { error: storageError } = await client.storage
          .from(bucket)
          .remove(paths);
        if (storageError) throw storageError;
      }

      const deletedAt = now.toISOString();
      const { error: updateError } = await client
        .from("conversation_attachments")
        .update({
          status: "deleted",
          deleted_at: deletedAt,
          updated_at: deletedAt,
        })
        .lte("expires_at", now.toISOString())
        .is("deleted_at", null);
      if (updateError) throw updateError;

      return attachments.map((attachment) => ({
        ...attachment,
        status: "deleted",
        deletedAt: now,
        updatedAt: now,
      }));
    },

    async createOrder(input) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("orders")
        .insert({
          session_id: input.sessionId,
          customer_name: input.customerName,
          customer_email: input.customerEmail,
          customer_phone: input.customerPhone,
          shipping_address: input.shippingAddress,
          subtotal: input.subtotal,
          status: input.status,
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapOrder(data as OrderRow);
    },

    async createOrderItems(orderId, items) {
      assertSupabaseRuntimeConfigured();
      if (!items.length) return [];
      const { data, error } = await client
        .from("order_items")
        .insert(
          items.map((item) => ({
            order_id: orderId,
            product_id: item.productId,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            product_snapshot: item.productSnapshot,
          })),
        )
        .select("*");
      if (error) throw error;
      return ((data ?? []) as OrderItemRow[]).map(mapOrderItem);
    },

    async createPayment(input) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("payments")
        .insert({
          order_id: input.orderId,
          provider: toStoredPaymentProvider(input.provider),
          amount: input.amount,
          status: input.status,
          mock_transaction_id: input.transactionId,
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapPayment(data as PaymentRow);
    },

    async getOrderConfirmation(orderId) {
      assertSupabaseRuntimeConfigured();
      const orderResult = await client
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();
      if (orderResult.error) throw orderResult.error;
      if (!orderResult.data) return null;

      const itemsResult = await client
        .from("order_items")
        .select("*")
        .eq("order_id", orderId);
      if (itemsResult.error) throw itemsResult.error;

      const paymentResult = await client
        .from("payments")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle();
      if (paymentResult.error) throw paymentResult.error;

      return {
        order: mapOrder(orderResult.data as OrderRow),
        items: ((itemsResult.data ?? []) as OrderItemRow[]).map(mapOrderItem),
        payment: paymentResult.data
          ? mapPayment(paymentResult.data as PaymentRow)
          : null,
      };
    },

    async createWarrantyTicket(input) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("warranties")
        .insert({
          order_id: input.orderId,
          product_id: input.productId,
          serial_number: input.serialNumber,
          customer_phone: input.customerPhone,
          service_center: input.serviceCenter,
          issue_description: input.issueDescription,
          has_phongvu_care: input.hasPhongvuCare ?? false,
        })
        .select("*")
        .single();
      if (error) throw error;
      return mapWarranty(data as WarrantyRow);
    },

    async getWarrantyBySerial(serialNumber) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("warranties")
        .select("*")
        .eq("serial_number", serialNumber)
        .maybeSingle();
      if (error) throw error;
      return data ? mapWarranty(data as WarrantyRow) : null;
    },

    async getWarrantyPolicies() {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("warranty_policies")
        .select("*");
      if (error) throw error;
      return ((data ?? []) as WarrantyPolicyRow[]).map(mapWarrantyPolicy);
    },

    async getWarrantyPolicyByCode(code) {
      assertSupabaseRuntimeConfigured();
      const { data, error } = await client
        .from("warranty_policies")
        .select("*")
        .eq("code", code)
        .maybeSingle();
      if (error) throw error;
      return data ? mapWarrantyPolicy(data as WarrantyPolicyRow) : null;
    },
  };
}

export const commerceAdapter = createSupabaseCommerceAdapter(supabase);

export const productAdapter = {
  getProducts: commerceAdapter.searchProducts,
  getProductById: commerceAdapter.getProductById,
  checkProductStock: commerceAdapter.checkProductStock,
  checkProductPrice: commerceAdapter.checkProductPrice,
  getActivePromotions: commerceAdapter.getActivePromotions,
};

export const cartAdapter = {
  getCartBySession: commerceAdapter.getCartBySession,
  addToCart: commerceAdapter.addToCart,
};

export const eventAdapter = {
  recordEvent: commerceAdapter.recordEvent,
  getEventsBySession: commerceAdapter.getEventsBySession,
};

export const conversationAdapter = {
  getOrCreateConversation: commerceAdapter.getOrCreateConversation,
  getConversationContext: commerceAdapter.getConversationContext,
  updateConversationContext: commerceAdapter.updateConversationContext,
  addMessage: commerceAdapter.addMessage,
};

export const warrantyAdapter = {
  createWarrantyTicket: commerceAdapter.createWarrantyTicket,
  getWarrantyBySerial: commerceAdapter.getWarrantyBySerial,
};

export const policyAdapter = {
  getWarrantyPolicies: commerceAdapter.getWarrantyPolicies,
  getWarrantyPolicyByCode: commerceAdapter.getWarrantyPolicyByCode,
};

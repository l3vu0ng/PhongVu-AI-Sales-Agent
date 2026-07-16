import { z } from "zod";
import type {
  Product,
  Promotion,
  ConversationMessage,
  Conversation,
  EventType,
  Event,
  CartItem,
  Evidence,
  ProductCard,
  ComparisonProduct,
  AgentPayload,
  AgentActionType,
  AgentAction,
  MessageAttachment,
  SessionPreferences,
  AgentSession,
} from "./index";

// Product Zod Schema
export const productSchema = z.object({
  id: z.string().uuid(),
  sku: z.string(),
  name: z.string(),
  brand: z.string(),
  category: z.string(),
  subcategory: z.string().optional(),
  priceOriginal: z.number(),
  priceSale: z.number().optional(),
  installmentAvailable: z.boolean(),
  specs: z.record(z.string(), z.any()),
  description: z.string().optional(),
  imageUrls: z.array(z.string()),
  rating: z.number().optional(),
  reviewCount: z.number().optional(),
  warrantyMonths: z.number().optional(),
  warrantyDetails: z.string().optional(),
  stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]),
  sourceUrl: z.string().optional(),
  dataVersion: z.string(),
  lastSeenAt: z.date(),
  confidence: z.number(),
  createdAt: z.date(),
  updatedAt: z.date(),
}) satisfies z.ZodType<Product>;

// Promotion Zod Schema
export const promotionSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().optional(),
  discountType: z.enum(["percentage", "fixed", "bundle"]),
  discountValue: z.number(),
  productIds: z.array(z.string().uuid()).optional(),
  category: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  isActive: z.boolean(),
}) satisfies z.ZodType<Promotion>;

// Conversation Zod Schema
export const conversationMessageSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  timestamp: z.date(),
  payload: z.lazy(() => agentPayloadSchema).optional(),
  payloads: z.array(z.lazy(() => agentPayloadSchema)).optional(),
  attachments: z
    .array(
      z.object({
        id: z.string().uuid(),
        type: z.literal("image"),
        contentType: z.string(),
        previewUrl: z.string().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
        status: z
          .enum(["uploaded", "analyzing", "matched", "no_match", "failed"])
          .optional(),
      }) satisfies z.ZodType<MessageAttachment>,
    )
    .optional(),
}) satisfies z.ZodType<ConversationMessage>;

export const conversationSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string(),
  userId: z.string().optional(),
  messages: z.array(conversationMessageSchema),
  agentContext: z.record(z.string(), z.any()).optional(),
  summary: z.string().optional(),
  resolutionType: z.enum(["resolved", "handoff", "abandoned"]).optional(),
  inquiryCategory: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
}) satisfies z.ZodType<Conversation>;

// Event Zod Schema
export const eventTypeSchema = z.enum([
  "product_view",
  "comparison",
  "add_to_cart",
  "checkout",
  "purchase",
  "chat_start",
  "chat_end",
  "agent_action",
  "handoff",
]) satisfies z.ZodType<EventType>;

export const eventSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string(),
  eventType: eventTypeSchema,
  productId: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.any()),
  createdAt: z.date(),
}) satisfies z.ZodType<Event>;

// Cart Zod Schema
export const cartItemSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string(),
  productId: z.string().uuid(),
  quantity: z.number().min(1),
  addedAt: z.date(),
}) satisfies z.ZodType<CartItem>;

// Session Zod Schemas
export const sessionPreferencesSchema = z.object({
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
  category: z.string().optional(),
  useCase: z.string().optional(),
  preferredBrands: z.array(z.string()).optional(),
  rejectedBrands: z.array(z.string()).optional(),
  location: z.string().optional(),
  urgency: z.enum(["low", "medium", "high"]).optional(),
}) satisfies z.ZodType<SessionPreferences>;

export const agentSessionSchema = z.object({
  id: z.string(),
  preferences: sessionPreferencesSchema,
  lastInteractionAt: z.date(),
  createdAt: z.date(),
}) satisfies z.ZodType<AgentSession>;

// Agent Action Schemas
export const agentActionTypeSchema = z.enum([
  "add_to_cart",
  "remove_from_cart",
  "compare",
  "open_product",
]) satisfies z.ZodType<AgentActionType>;

export const agentActionSchema = z.object({
  type: agentActionTypeSchema,
  actionId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  productIds: z.array(z.string().uuid()).optional(),
  quantity: z.number().optional(),
}) satisfies z.ZodType<AgentAction>;

// Evidence Schema
export const evidenceSchema = z.object({
  source: z.string(),
  sourceUrl: z.string().optional(),
  dataVersion: z.string().optional(),
  lastUpdated: z.date().optional(),
  confidence: z.number().optional(),
  content: z.string(),
}) satisfies z.ZodType<Evidence>;

// Agent Payload Schemas
export const productCardSchema = z.object({
  product: productSchema,
  reasonCodes: z.array(z.string()),
}) satisfies z.ZodType<ProductCard>;

export const comparisonProductSchema = z.object({
  product: productSchema,
  pros: z.array(z.string()),
  cons: z.array(z.string()),
}) satisfies z.ZodType<ComparisonProduct>;

export const agentPayloadSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message"),
    markdown: z.string(),
    evidence: z.array(evidenceSchema).optional(),
  }),
  z.object({
    type: z.literal("product_cards"),
    products: z.array(productCardSchema),
  }),
  z.object({
    type: z.literal("comparison"),
    products: z.array(comparisonProductSchema),
  }),
  z.object({
    type: z.literal("clarification"),
    question: z.string(),
    options: z.array(z.string()).optional(),
  }),
  z.object({
    type: z.literal("action_confirmation"),
    action: agentActionSchema,
    risk: z.enum(["low", "medium", "high"]),
    explanation: z.string(),
  }),
  z.object({
    type: z.literal("action_success"),
    product_id: z.string().optional(),
  }),
  z.object({
    type: z.literal("handoff"),
    reason: z.string(),
    summary: z.string(),
  }),
]) satisfies z.ZodType<AgentPayload>;

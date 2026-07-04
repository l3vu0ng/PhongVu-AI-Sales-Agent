// Product Types
export interface Product {
  id: string
  sku: string
  name: string
  brand: string
  category: string
  subcategory?: string
  priceOriginal: number
  priceSale?: number
  installmentAvailable: boolean
  specs: Record<string, unknown>
  description?: string
  imageUrls: string[]
  rating?: number
  reviewCount?: number
  warrantyMonths?: number
  warrantyDetails?: string
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock'
  sourceUrl?: string
  dataVersion: string
  lastSeenAt: Date
  confidence: number
  createdAt: Date
  updatedAt: Date
}

// Promotion Types
export interface Promotion {
  id: string
  title: string
  description?: string
  discountType: 'percentage' | 'fixed' | 'bundle'
  discountValue: number
  productIds?: string[]
  category?: string
  startDate?: Date
  endDate?: Date
  isActive: boolean
}

// Conversation Types
export interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  payload?: AgentPayload
}

export interface Conversation {
  id: string
  sessionId: string
  userId?: string
  messages: ConversationMessage[]
  summary?: string
  resolutionType?: 'resolved' | 'handoff' | 'abandoned'
  inquiryCategory?: string
  createdAt: Date
  updatedAt: Date
}

// Event Types
export type EventType =
  | 'product_view'
  | 'comparison'
  | 'add_to_cart'
  | 'checkout'
  | 'purchase'
  | 'chat_start'
  | 'chat_end'
  | 'agent_action'
  | 'handoff'

export interface Event {
  id: string
  sessionId: string
  eventType: EventType
  productId?: string
  metadata: Record<string, unknown>
  createdAt: Date
}

// Cart Types
export interface CartItem {
  id: string
  sessionId: string
  productId: string
  quantity: number
  addedAt: Date
}

// Agent Payload Types
export type AgentPayloadType =
  | 'message'
  | 'product_cards'
  | 'comparison'
  | 'clarification'
  | 'action_confirmation'
  | 'handoff'

export interface Evidence {
  source: string
  sourceUrl?: string
  dataVersion?: string
  lastUpdated?: Date
  confidence?: number
  content: string
}

export interface ProductCard {
  product: Product
  reasonCodes: string[]
}

export interface ComparisonProduct {
  product: Product
  pros: string[]
  cons: string[]
}

export type AgentPayload =
  | {
      type: 'message'
      markdown: string
      evidence?: Evidence[]
    }
  | {
      type: 'product_cards'
      products: ProductCard[]
    }
  | {
      type: 'comparison'
      products: ComparisonProduct[]
    }
  | {
      type: 'clarification'
      question: string
      options?: string[]
    }
  | {
      type: 'action_confirmation'
      action: AgentAction
      risk: 'low' | 'medium' | 'high'
      explanation: string
    }
  | {
      type: 'handoff'
      reason: string
      summary: string
    }

// Agent Action Types
export type AgentActionType = 'add_to_cart' | 'compare' | 'open_product'
export interface AgentAction {
  type: AgentActionType
  productId?: string
  productIds?: string[]
  quantity?: number
}

// Tool Types
export interface ToolParam {
  name: string
  type: 'string' | 'number' | 'boolean' | 'array' | 'object'
  required: boolean
  description: string
}

export interface ToolDefinition<TInput = Record<string, unknown>, TOutput = unknown> {
  name: string
  description: string
  params: ToolParam[]
  execute: (input: TInput) => Promise<TOutput>
}

// Session Types
export interface SessionPreferences {
  budgetMin?: number
  budgetMax?: number
  category?: string
  useCase?: string
  preferredBrands?: string[]
  rejectedBrands?: string[]
  location?: string
  urgency?: 'low' | 'medium' | 'high'
}

export interface AgentSession {
  id: string
  preferences: SessionPreferences
  lastInteractionAt: Date
  createdAt: Date
}

// LLM Provider Types
export type LLMProvider = 'openai' | 'gemini'
export type GeminiModel = 'gemini-2.0-flash' | 'gemini-2.0-flash-lite'
export type OpenAIModel = 'gpt-4o' | 'gpt-4o-mini'
export type LLMModel = GeminiModel | OpenAIModel

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface LLMResponse {
  content: string
  model: LLMModel
  usage?: {
    inputTokens: number
    outputTokens: number
  }
}

export interface LLMProviderClient {
  chat: (params: {
    messages: LLMMessage[]
    model?: LLMModel
    systemPrompt?: string
    temperature?: number
    maxTokens?: number
  }) => Promise<LLMResponse>
}

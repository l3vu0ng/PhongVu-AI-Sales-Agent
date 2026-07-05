export type LLMProvider = "openai" | "gemini" | "mimo";
export type GeminiModel = "gemini-2.0-flash" | "gemini-2.0-flash-lite";
export type OpenAIModel = "gpt-4o" | "gpt-4o-mini";
export type MimoModel = "mimo-v2.5pr" | string;
export type LLMModel = GeminiModel | OpenAIModel | MimoModel;

export interface LLMMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface LLMResponse {
  content: string;
  model: LLMModel;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface LLMProviderClient {
  chat: (params: {
    messages: LLMMessage[];
    model?: LLMModel;
    systemPrompt?: string;
    temperature?: number;
    maxTokens?: number;
  }) => Promise<LLMResponse>;
}

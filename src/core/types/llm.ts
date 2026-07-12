export type LLMProvider = "openai" | "kimi";
export type KimiModel = "moonshot-v1-8k" | "moonshot-v1-32k" | string;
export type OpenAIModel = "gpt-4o" | "gpt-4o-mini";
export type LLMModel = KimiModel | OpenAIModel;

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

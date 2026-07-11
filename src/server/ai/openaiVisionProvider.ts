import type { LLMResponse, LLMMessage } from "@/core/types";
import { traceLLMGeneration } from "@/core/utils/tracing";
import type { VisualProductSignals } from "../agent/image-search/types";

const DEFAULT_VISION_MODEL = "gpt-4o-mini";
const OPENAI_API_BASE_URL = "https://api.openai.com/v1";

const VISION_SYSTEM_PROMPT = `
You are a product signal extraction assistant. Analyze the uploaded image and extract structured product details.
You must return a valid JSON object matching this schema:
{
  "category": "string (e.g. Laptop, Phone, Monitor, Keyboard, Mouse, Headset, SSD, RAM, Desktop, or other. Null/empty if completely indistinguishable)",
  "categoryConfidence": "high" | "medium" | "low",
  "brand": "string (e.g. Asus, Acer, Dell, HP, Lenovo, Apple, MSI, Samsung, LG, Logitech, Razer, Xiaomi, etc. Null if not visible)",
  "brandConfidence": "high" | "medium" | "low",
  "series": "string (e.g. TUF Gaming, Inspiron, Macbook Air, Vostro, Zenbook, Rog. Null if not visible)",
  "modelCode": "string (specific part number or model code if visible on the device, e.g. FA507NV, 15M-FE0013DX. Null if not visible)",
  "visibleText": ["array of text strings visibly written on the product, brand logo, serial numbers, labels, specs sticker, etc."],
  "color": "string (e.g. Black, Silver, Grey. Null if not visible)",
  "formFactor": "string (e.g. Laptop, Clamshell, Curved, Tenkeyless. Null if not visible)",
  "productTypeDescription": "brief description of the product type/features visible in the image",
  "tokens": ["list of descriptive search keywords/tokens derived from the visual details"],
  "uncertaintyReasons": ["reasons why the model or brand cannot be identified with high confidence, if applicable"]
}

Rules:
1. Do not make up or guess modelCode or series if they are not explicitly visible. Only return them if there is legible visual evidence.
2. Return ONLY the JSON object.
`;

export function createOpenAIVisionProvider(
  options: {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  } = {},
) {
  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY ?? "";
  const baseUrl =
    options.baseUrl ?? process.env.OPENAI_BASE_URL ?? OPENAI_API_BASE_URL;
  const defaultModel =
    options.model ?? process.env.OPENAI_VISION_MODEL ?? DEFAULT_VISION_MODEL;

  return {
    async extractProductSignals(params: {
      imageUrl: string;
      userQuery?: string;
      detail?: "low" | "high" | "auto";
    }): Promise<VisualProductSignals> {
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is required");
      }

      const model = defaultModel;
      const detail = params.detail ?? "high";

      const formattedMessages = [
        {
          role: "system",
          content: VISION_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Identify the product in this image. Additional context query: ${params.userQuery ?? ""}`,
            },
            {
              type: "image_url",
              image_url: {
                url: params.imageUrl,
                detail,
              },
            },
          ],
        },
      ];

      const logMessages: LLMMessage[] = [
        {
          role: "user",
          content: `Extract signals for image url: ${params.imageUrl}. Query: ${params.userQuery ?? ""}`,
        },
      ];

      const traceResult = await traceLLMGeneration(
        "openai_vision",
        model,
        logMessages,
        VISION_SYSTEM_PROMPT,
        async (): Promise<LLMResponse> => {
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model,
              messages: formattedMessages,
              response_format: { type: "json_object" },
              temperature: 0.1,
              max_tokens: 1024,
            }),
          });

          if (!response.ok) {
            let errorBody = "";
            try {
              errorBody = await response.text();
            } catch {
              // ignore
            }
            throw new Error(
              `OpenAI Vision API request failed: ${response.status} ${response.statusText} - ${errorBody}`,
            );
          }

          const data = await response.json();
          const content = data.choices?.[0]?.message?.content?.trim() ?? "{}";

          return {
            content,
            model,
            usage: {
              inputTokens: data.usage?.prompt_tokens ?? 0,
              outputTokens: data.usage?.completion_tokens ?? 0,
            },
          };
        },
      );

      return JSON.parse(traceResult.content) as VisualProductSignals;
    },
  };
}

export const openaiVisionProvider = createOpenAIVisionProvider();

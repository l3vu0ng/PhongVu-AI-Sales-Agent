import { afterEach, describe, expect, it, vi } from "vitest";
import { createOpenAIProvider } from "@/server/ai/openaiProvider";

describe("OpenAI provider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls OpenAI chat completions and maps the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "I can help you choose the right laptop.",
            },
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 12,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = createOpenAIProvider({
      apiKey: "openai-key",
      model: "gpt-4o-mini",
    });
    const response = await provider.chat({
      systemPrompt: "You are a sales agent.",
      messages: [{ role: "user", content: "Hello" }],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.openai.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer openai-key",
        }),
        body: expect.stringContaining('"model":"gpt-4o-mini"'),
      }),
    );
    expect(response).toMatchObject({
      content: "I can help you choose the right laptop.",
      model: "gpt-4o-mini",
      usage: { inputTokens: 10, outputTokens: 12 },
    });
  });

  it("fails fast when OpenAI API key is missing", async () => {
    const provider = createOpenAIProvider({ apiKey: "" });

    await expect(
      provider.chat({ messages: [{ role: "user", content: "hello" }] }),
    ).rejects.toThrow("OPENAI_API_KEY is required");
  });
});

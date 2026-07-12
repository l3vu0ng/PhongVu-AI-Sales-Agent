import { afterEach, describe, expect, it, vi } from "vitest";
import { createKimiProvider } from "@/server/ai/kimiProvider";

describe("Kimi provider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Kimi chat completions and maps the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "Xin chao, toi co the tu van san pham cho ban.",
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

    const provider = createKimiProvider({ apiKey: "kimi-key" });
    const response = await provider.chat({
      systemPrompt: "You are a sales agent.",
      messages: [{ role: "user", content: "Xin chao" }],
      model: "kimi-k2.6",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/chat/completions"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer kimi-key",
        }),
      }),
    );
    expect(response).toMatchObject({
      content: "Xin chao, toi co the tu van san pham cho ban.",
      model: "kimi-k2.6",
      usage: { inputTokens: 10, outputTokens: 12 },
    });
  });

  it("fails fast when Kimi API key is missing", async () => {
    const provider = createKimiProvider({ apiKey: "" });

    await expect(
      provider.chat({ messages: [{ role: "user", content: "hello" }] }),
    ).rejects.toThrow("KIMI_API_KEY is required");
  });
});

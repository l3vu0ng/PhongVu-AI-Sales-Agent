import { afterEach, describe, expect, it, vi } from "vitest";
import { createGeminiProvider } from "@/server/ai/geminiProvider";

describe("Gemini provider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Gemini generateContent and maps the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                { text: "Xin chao, toi co the tu van san pham cho ban." },
              ],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 12,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = createGeminiProvider({ apiKey: "gemini-key" });
    const response = await provider.chat({
      systemPrompt: "You are a sales agent.",
      messages: [{ role: "user", content: "Xin chao" }],
      model: "gemini-2.0-flash",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        "/models/gemini-2.0-flash:generateContent?key=gemini-key",
      ),
      expect.objectContaining({ method: "POST" }),
    );
    expect(response).toMatchObject({
      content: "Xin chao, toi co the tu van san pham cho ban.",
      model: "gemini-2.0-flash",
      usage: { inputTokens: 10, outputTokens: 12 },
    });
  });

  it("fails fast when Gemini API key is missing", async () => {
    const provider = createGeminiProvider({ apiKey: "" });

    await expect(
      provider.chat({ messages: [{ role: "user", content: "hello" }] }),
    ).rejects.toThrow("GEMINI_API_KEY is required");
  });
});

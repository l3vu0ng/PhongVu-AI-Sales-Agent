import { afterEach, describe, expect, it, vi } from "vitest";
import { createOpenAIVisionProvider } from "@/server/ai/openaiVisionProvider";

describe("OpenAI vision provider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls OpenAI chat completions with image payload and parses the JSON response", async () => {
    const mockSignals = {
      category: "Laptop",
      categoryConfidence: "high",
      brand: "Asus",
      brandConfidence: "high",
      series: "TUF Gaming",
      modelCode: "FA507NV",
      visibleText: ["ASUS", "TUF"],
      color: "Black",
      formFactor: "Laptop",
      productTypeDescription: "A black ASUS gaming laptop",
      tokens: ["asus", "tuf", "laptop"],
      uncertaintyReasons: [],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify(mockSignals),
            },
          },
        ],
        usage: {
          prompt_tokens: 200,
          completion_tokens: 80,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = createOpenAIVisionProvider({
      apiKey: "openai-key",
      model: "gpt-4o-mini",
    });

    const result = await provider.extractProductSignals({
      imageUrl: "https://example.com/laptop.jpg",
      userQuery: "I need a gaming laptop",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.openai.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer openai-key",
          "Content-Type": "application/json",
        }),
        body: expect.stringContaining('"type":"json_object"'),
      }),
    );

    // Verify the parsed body parameters
    const fetchBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(fetchBody.model).toBe("gpt-4o-mini");
    expect(fetchBody.response_format).toEqual({ type: "json_object" });

    // User message must contain image_url block
    const userMsg = fetchBody.messages.find(
      (m: { role: string }) => m.role === "user",
    );
    expect(userMsg).toBeDefined();
    expect(userMsg.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "text" }),
        expect.objectContaining({
          type: "image_url",
          image_url: expect.objectContaining({
            url: "https://example.com/laptop.jpg",
            detail: "high",
          }),
        }),
      ]),
    );

    expect(result).toEqual(mockSignals);
  });

  it("fails fast when OpenAI API key is missing", async () => {
    const provider = createOpenAIVisionProvider({ apiKey: "" });

    await expect(
      provider.extractProductSignals({
        imageUrl: "https://example.com/laptop.jpg",
      }),
    ).rejects.toThrow("OPENAI_API_KEY is required");
  });
});

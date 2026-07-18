import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrowseAndExtractTool } from "@/server/agent/tools/browseAndExtractTool";
import {
  executeTool,
  ToolExecutionError,
} from "@/server/agent/guardedToolExecutor";
import type { AgentToolRegistry } from "@/server/agent/toolRegistry";

function streamFrom(events: unknown[]) {
  return (async function* () {
    for (const event of events) {
      yield event;
    }
  })();
}

describe("browse_and_extract tool", () => {
  const originalEnv = process.env;
  const stream = vi.fn();

  beforeEach(() => {
    process.env = { ...originalEnv, TINYFISH_API_KEY: "test-tinyfish-key" };
    stream.mockReset();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.useRealTimers();
  });

  it("returns bounded extracted data with source attribution for an allowed URL", async () => {
    stream.mockResolvedValueOnce(
      streamFrom([
        { type: "STARTED" },
        { type: "PROGRESS", purpose: "Check page" },
        {
          type: "COMPLETE",
          result: {
            products: [{ name: "Test Product", price: "100", extra: "drop" }],
            title: "Laptop listing",
            summary: "A page with laptops.",
            ignored: "drop",
          },
        },
      ]),
    );
    const tool = createBrowseAndExtractTool({
      clientFactory: () => ({ agent: { stream } }),
    });

    const result = await tool.execute(
      { url: "https://phongvu.vn/laptop", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] },
    );

    expect(result).toEqual({
      products: [{ name: "Test Product", price: "100" }],
      title: "Laptop listing",
      summary: "A page with laptops.",
      evidence: [
        {
          source: "tinyfish",
          sourceUrl: "https://phongvu.vn/laptop",
          content: "A page with laptops.",
          confidence: 0.7,
        },
      ],
      trace: {
        provider: "tinyfish",
        url: "https://phongvu.vn/laptop",
        goal: "Find laptops",
        attempts: 1,
        progress: ["Check page"],
        outcome: "completed",
      },
    });
    expect(stream).toHaveBeenCalledWith({
      url: "https://phongvu.vn/laptop",
      goal: "Find laptops",
    });
  });

  it("rejects a denied URL before TinyFish can browse it", async () => {
    const tool = createBrowseAndExtractTool({
      clientFactory: () => ({ agent: { stream } }),
    });

    await expect(
      tool.execute(
        { url: "https://attacker.com/malicious", goal: "Find laptops" },
        { sessionId: "sess-1", roles: ["customer"] },
      ),
    ).rejects.toThrow(ToolExecutionError);

    try {
      await tool.execute(
        { url: "https://attacker.com/malicious", goal: "Find laptops" },
        { sessionId: "sess-1", roles: ["customer"] },
      );
    } catch (err) {
      expect(err).toBeInstanceOf(ToolExecutionError);
      const toolError = err as ToolExecutionError;
      expect(toolError.code).toBe("ROLE_FORBIDDEN");
      expect(toolError.message).toContain("URL domain not authorized");
    }
    expect(stream).not.toHaveBeenCalled();
  });

  it("returns a safe timeout error after the configured retry budget", async () => {
    vi.useFakeTimers();
    stream.mockImplementation(async () =>
      (async function* () {
        await new Promise((resolve) => setTimeout(resolve, 30_000));
        yield { type: "STARTED" };
      })(),
    );
    const tool = createBrowseAndExtractTool({
      clientFactory: () => ({ agent: { stream } }),
      timeoutMs: 100,
      maxRetries: 1,
    });

    const promise = tool.execute(
      { url: "https://timeout.test.com", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] },
    );

    await vi.advanceTimersByTimeAsync(250);

    const result = await promise;
    expect(result).toEqual({
      error: {
        code: "TINYFISH_TIMEOUT",
        message: "browse_and_extract timed out before TinyFish completed",
        retryable: true,
      },
      evidence: [],
      trace: {
        provider: "tinyfish",
        url: "https://timeout.test.com",
        goal: "Find laptops",
        attempts: 2,
        progress: [],
        outcome: "timeout",
      },
    });
    expect(stream).toHaveBeenCalledTimes(2);
  });

  it("returns a safe error when TinyFish output is malformed", async () => {
    stream.mockResolvedValueOnce(
      streamFrom([{ type: "COMPLETE", result: { products: "not an array" } }]),
    );
    const tool = createBrowseAndExtractTool({
      clientFactory: () => ({ agent: { stream } }),
    });

    const result = await tool.execute(
      { url: "https://phongvu.vn/laptop", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] },
    );

    expect(result.error).toEqual({
      code: "TINYFISH_MALFORMED_OUTPUT",
      message: "TinyFish returned output outside the browse_and_extract schema",
      retryable: false,
    });
    expect(result.evidence).toEqual([]);
    expect(result.trace.outcome).toBe("malformed_output");
  });

  it("surfaces policy and trace hooks through the governed executor without side effects", async () => {
    const registry = {
      browse_and_extract: createBrowseAndExtractTool({
        clientFactory: () => ({ agent: { stream } }),
      }),
    } as unknown as AgentToolRegistry;
    const onToolError = vi.fn();
    const afterTool = vi.fn();

    await expect(
      executeTool(
        registry,
        "browse_and_extract",
        { url: "https://attacker.com/malicious", goal: "Find laptops" },
        {
          context: { sessionId: "sess-1", roles: ["customer"] },
          hooks: { afterTool, onToolError },
        },
      ),
    ).rejects.toThrow(ToolExecutionError);

    expect(stream).not.toHaveBeenCalled();
    expect(afterTool).not.toHaveBeenCalled();
    expect(onToolError).toHaveBeenCalledWith(
      expect.objectContaining({ name: "browse_and_extract" }),
      expect.objectContaining({ code: "ROLE_FORBIDDEN" }),
    );
  });
});

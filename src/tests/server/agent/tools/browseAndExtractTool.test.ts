import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createBrowseAndExtractTool } from "@/server/agent/tools/browseAndExtractTool";
import { ToolExecutionError } from "@/server/agent/guardedToolExecutor";

vi.mock("@tiny-fish/sdk", () => {
  return {
    TinyFish: class {
      agent = {
        stream: vi.fn().mockImplementation(async (opts) => {
          if (opts.url === "https://timeout.test.com") {
            // Return stream that never finishes or takes too long
            return (async function* () {
              await new Promise((resolve) => setTimeout(resolve, 30000));
              yield { type: "STARTED" };
            })();
          }
          if (opts.url === "https://error-sdk.test.com") {
            throw new Error("SDK Failure");
          }
          return (async function* () {
            yield { type: "STARTED" };
            yield { type: "PROGRESS", purpose: "Check page" };
            yield {
              type: "COMPLETE",
              status: "COMPLETED",
              result: { products: [{ name: "Test Product", price: "100" }] },
            };
          })();
        }),
      };
    },
  };
});

describe("browse_and_extract tool", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, TINYFISH_API_KEY: "test-tinyfish-key" };
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should successfully browse and extract from an allowed URL", async () => {
    const tool = createBrowseAndExtractTool();
    const result = await tool.execute(
      { url: "https://phongvu.vn/laptop", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] }
    );

    expect(result).toHaveProperty("products");
    expect(result.products?.[0].name).toBe("Test Product");
  });

  it("should reject browsing a denied URL with ToolExecutionError ROLE_FORBIDDEN", async () => {
    const tool = createBrowseAndExtractTool();
    
    await expect(
      tool.execute(
        { url: "https://attacker.com/malicious", goal: "Find laptops" },
        { sessionId: "sess-1", roles: ["customer"] }
      )
    ).rejects.toThrow(ToolExecutionError);

    try {
      await tool.execute(
        { url: "https://attacker.com/malicious", goal: "Find laptops" },
        { sessionId: "sess-1", roles: ["customer"] }
      );
    } catch (err: any) {
      expect(err.code).toBe("ROLE_FORBIDDEN");
      expect(err.message).toContain("URL domain not authorized");
    }
  });

  it("should fail gracefully and return error output when TinyFish times out", async () => {
    const tool = createBrowseAndExtractTool();
    vi.useFakeTimers();
    
    const promise = tool.execute(
      { url: "https://timeout.test.com", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] }
    );

    await vi.advanceTimersByTimeAsync(35000);

    const result = await promise;
    expect(result).toHaveProperty("error");
    expect(result.error).toContain("Timeout");
    
    vi.useRealTimers();
  });

  it("should fail gracefully and return error output when TinyFish throws error", async () => {
    const tool = createBrowseAndExtractTool();
    const result = await tool.execute(
      { url: "https://error-sdk.test.com", goal: "Find laptops" },
      { sessionId: "sess-1", roles: ["customer"] }
    );

    expect(result).toHaveProperty("error");
    expect(result.error).toContain("SDK Failure");
  });
});

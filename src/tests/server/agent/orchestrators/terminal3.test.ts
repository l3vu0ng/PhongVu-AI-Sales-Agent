import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createTerminal3Orchestrator } from "@/server/agent/orchestrators/terminal3";
import * as t3nSdk from "@terminal3/t3n-sdk";

vi.mock("@terminal3/t3n-sdk", () => {
  return {
    T3nClient: class {
      handshake = vi.fn().mockResolvedValue(undefined);
      authenticate = vi.fn().mockResolvedValue({ value: "did:t3n:mocked" });
    },
    TenantClient: class {
      // mock tenant client methods if needed
    },
    setEnvironment: vi.fn(),
    loadWasmComponent: vi.fn().mockResolvedValue({}),
    eth_get_address: vi.fn().mockReturnValue("0x123"),
    metamask_sign: vi.fn().mockReturnValue(vi.fn()),
    createEthAuthInput: vi.fn().mockReturnValue({}),
    getNodeUrl: vi.fn().mockReturnValue("http://mocknode"),
  };
});

describe("createTerminal3Orchestrator", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      T3N_API_KEY: "test-t3n-key",
      DID: "did:t3n:test",
    };
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should initialize and orchestrate correctly", async () => {
    const orchestrator = createTerminal3Orchestrator({
      apiKey: process.env.T3N_API_KEY!,
      did: process.env.DID!,
    });

    // Test the initialization process
    await orchestrator.init();

    expect(t3nSdk.setEnvironment).toHaveBeenCalledWith("testnet");
    expect(t3nSdk.loadWasmComponent).toHaveBeenCalled();

    const result = await orchestrator.orchestrate("Buy laptop", {
      user: "test",
    });
    expect(result).toBeDefined();
  });

  it("should throw error if orchestrate is called before init", async () => {
    const orchestrator = createTerminal3Orchestrator({
      apiKey: process.env.T3N_API_KEY!,
      did: process.env.DID!,
    });

    await expect(
      orchestrator.orchestrate("Buy laptop", { user: "test" }),
    ).rejects.toThrow(
      "Terminal3 Orchestrator not initialized. Call init() first.",
    );
  });
});

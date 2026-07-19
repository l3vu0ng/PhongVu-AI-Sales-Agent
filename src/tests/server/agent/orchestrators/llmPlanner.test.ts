import { describe, expect, it, vi, beforeEach } from "vitest";
import { createLLMPlannerOrchestrator } from "@/server/agent/orchestrators/llmPlanner";
import type { OrchestrationRunInput } from "@/server/agent/orchestrators/types";
import { ToolExecutionError } from "@/server/agent/guardedToolExecutor";
import type { LLMProviderClient } from "@/core/types";

describe("LLM Planner Orchestrator", () => {
  let mockLlm: { chat: ReturnType<typeof vi.fn> };
  let mockExecutor: { boundExecute: ReturnType<typeof vi.fn> };
  let baseInput: OrchestrationRunInput;

  beforeEach(() => {
    mockLlm = {
      chat: vi.fn(),
    };
    mockExecutor = {
      boundExecute: vi.fn(),
    };
    baseInput = {
      intent: {
        type: "product_action",
        query: "I want to check price",
        action: "check_price",
      },
      sessionId: "session-1",
      rawMessage: "I want to check price",
      executor: mockExecutor as OrchestrationRunInput["executor"],
    };
  });

  it("should return undefined immediately if mode is 'off'", async () => {
    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "off",
    });
    const result = await planner.run(baseInput);
    expect(result).toBeUndefined();
    expect(mockLlm.chat).not.toHaveBeenCalled();
  });

  it("should execute read-only tool in 'enabled' mode with valid JSON plan", async () => {
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "check_price", args: { productId: "123" } },
      ]),
    });
    mockExecutor.boundExecute.mockResolvedValueOnce({ price: 1000 });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(mockLlm.chat).toHaveBeenCalled();
    expect(mockExecutor.boundExecute).toHaveBeenCalledWith("check_price", {
      productId: "123",
    });
    expect(result).toBeDefined();
    expect(result?.evidence).toHaveLength(1);
    expect(result?.evidence[0].source).toBe("llm_planner");
    expect(result?.evidence[0].content).toContain("1000");
  });

  it("should return undefined if plan contains write tool", async () => {
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "add_to_cart", args: { productId: "123" } },
      ]),
    });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined();
    expect(mockExecutor.boundExecute).not.toHaveBeenCalled();
  });

  it("should return undefined on invalid JSON", async () => {
    mockLlm.chat.mockResolvedValueOnce({
      content:
        "I think you should check the price. Here is the tool: check_price",
    });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined();
    expect(mockExecutor.boundExecute).not.toHaveBeenCalled();
  });

  it("should return undefined in 'shadow' mode but log plan", async () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "check_stock", args: { productId: "123" } },
      ]),
    });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "shadow",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined(); // Falls back to deterministic
    expect(mockExecutor.boundExecute).not.toHaveBeenCalled(); // DOES NOT execute

    // Wait for the async shadow logging
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(consoleSpy).toHaveBeenCalledWith(
      "[SHADOW] LLM Planner generated plan:",
      expect.any(String),
    );
    consoleSpy.mockRestore();
  });

  it("should fallback if tool execution throws", async () => {
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "check_price", args: { productId: "123" } },
      ]),
    });
    mockExecutor.boundExecute.mockRejectedValueOnce(
      new ToolExecutionError("TOOL_FAILED", "Failed"),
    );

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined(); // Gracefully falls back
  });

  it("should return undefined when no executor is available for a valid plan", async () => {
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "check_price", args: { productId: "123" } },
      ]),
    });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const { executor: _executor, ...inputWithoutExecutor } = baseInput;
    const result = await planner.run(inputWithoutExecutor);

    expect(result).toBeUndefined();
  });

  it("should return undefined when the plan falls outside the active sales phase", async () => {
    // recommend_products is read-only but not allowed for a product_action turn.
    mockLlm.chat.mockResolvedValueOnce({
      content: JSON.stringify([
        { tool: "recommend_products", args: { query: "laptop" } },
      ]),
    });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined();
    expect(mockExecutor.boundExecute).not.toHaveBeenCalled();
  });

  it("should return undefined when the LLM call itself fails", async () => {
    mockLlm.chat.mockRejectedValueOnce(new Error("LLM unavailable"));

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "enabled",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined();
    expect(mockExecutor.boundExecute).not.toHaveBeenCalled();
  });

  it("should not log a shadow plan when the planner returns an empty plan", async () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    mockLlm.chat.mockResolvedValueOnce({ content: "[]" });

    const planner = createLLMPlannerOrchestrator({
      llm: mockLlm as LLMProviderClient,
      mode: "shadow",
    });
    const result = await planner.run(baseInput);

    expect(result).toBeUndefined();

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(consoleSpy).not.toHaveBeenCalledWith(
      "[SHADOW] LLM Planner generated plan:",
      expect.any(String),
    );
    consoleSpy.mockRestore();
  });
});

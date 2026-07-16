import { describe, expect, it, vi, beforeEach } from "vitest";
import { z } from "zod";
import {
  executeTool,
  ToolExecutionError,
} from "@/server/agent/guardedToolExecutor";
import type { AgentToolRegistry, AgentTool } from "@/server/agent/toolRegistry";

describe("guardedToolExecutor", () => {
  const mockExecute = vi.fn();

  const mockTool: AgentTool = {
    name: "add_to_cart" as never,
    description: "Mock tool",
    inputSchema: z.object({ productId: z.string(), quantity: z.number() }),
    riskLevel: "write",
    allowedRoles: ["customer"],
    requiresApproval: true,
    execute: mockExecute,
  };

  const mockRegistry = {
    add_to_cart: mockTool,
  } as unknown as AgentToolRegistry;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws TOOL_NOT_FOUND for unknown tools", async () => {
    await expect(
      executeTool(
        mockRegistry,
        "search_products" as never,
        {},
        {
          context: { sessionId: "123", roles: ["customer"] },
        },
      ),
    ).rejects.toThrowError(ToolExecutionError);
  });

  it("throws INVALID_ARGUMENTS on schema validation failure", async () => {
    await expect(
      executeTool(
        mockRegistry,
        "add_to_cart" as never,
        { productId: "123" }, // Missing quantity
        { context: { sessionId: "123", roles: ["customer"], confirmed: true } },
      ),
    ).rejects.toThrowError(/Invalid arguments/);
  });

  it("throws ROLE_FORBIDDEN if context lacks allowed roles", async () => {
    await expect(
      executeTool(
        mockRegistry,
        "add_to_cart" as never,
        { productId: "123", quantity: 1 },
        { context: { sessionId: "123", roles: ["guest"], confirmed: true } }, // "guest" not in allowedRoles
      ),
    ).rejects.toThrowError(/Role not authorized/);
  });

  it("throws APPROVAL_REQUIRED for cart mutations without explicit confirmation", async () => {
    await expect(
      executeTool(
        mockRegistry,
        "add_to_cart" as never,
        { productId: "123", quantity: 1 },
        {
          context: { sessionId: "123", roles: ["customer"], confirmed: false },
        },
      ),
    ).rejects.toThrowError(/requires explicit confirmation/);
  });

  it("executes tool and calls lifecycle hooks on success", async () => {
    mockExecute.mockResolvedValueOnce({ success: true });

    const beforeTool = vi.fn();
    const afterTool = vi.fn();
    const onToolError = vi.fn();

    const result = await executeTool(
      mockRegistry,
      "add_to_cart" as never,
      { productId: "123", quantity: 1 },
      {
        context: { sessionId: "123", roles: ["customer"], confirmed: true },
        hooks: { beforeTool, afterTool, onToolError },
      },
    );

    expect(result).toEqual({ success: true });
    expect(beforeTool).toHaveBeenCalledTimes(1);
    expect(afterTool).toHaveBeenCalledTimes(1);
    expect(afterTool).toHaveBeenCalledWith(
      expect.objectContaining({ name: "add_to_cart" }),
      { success: true },
    );
    expect(onToolError).not.toHaveBeenCalled();
    expect(mockExecute).toHaveBeenCalledWith(
      { productId: "123", quantity: 1 },
      expect.objectContaining({ sessionId: "123" }),
    );
  });

  it("calls onToolError hook if tool execution fails", async () => {
    const error = new Error("Database failure");
    mockExecute.mockRejectedValueOnce(error);

    const onToolError = vi.fn();

    await expect(
      executeTool(
        mockRegistry,
        "add_to_cart" as never,
        { productId: "123", quantity: 1 },
        {
          context: { sessionId: "123", roles: ["customer"], confirmed: true },
          hooks: { onToolError },
        },
      ),
    ).rejects.toThrowError(ToolExecutionError);

    expect(onToolError).toHaveBeenCalledTimes(1);
  });
});

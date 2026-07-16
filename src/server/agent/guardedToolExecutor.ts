import type {
  AgentToolRegistry,
  ToolName,
  AgentTool,
} from "@/server/agent/toolRegistry";

export type ToolRiskLevel = "read" | "write" | "critical";

export type ToolContext = {
  userId?: string;
  sessionId: string;
  roles: readonly string[];
  confirmed?: boolean;
  requestId?: string;
};

export class ToolExecutionError extends Error {
  constructor(
    public readonly code:
      | "TOOL_NOT_FOUND"
      | "INVALID_ARGUMENTS"
      | "ROLE_FORBIDDEN"
      | "APPROVAL_REQUIRED"
      | "HOOK_REJECTED"
      | "TOOL_FAILED",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ToolExecutionError";
  }
}

export const defaultToolPolicy = {
  authorize(tool: AgentTool<unknown, unknown>, context: ToolContext): void {
    const hasRole = tool.allowedRoles.some((role) =>
      context.roles.includes(role),
    );
    if (!hasRole) {
      throw new ToolExecutionError(
        "ROLE_FORBIDDEN",
        `Role not authorized for tool ${tool.name}`,
      );
    }

    if (tool.riskLevel === "critical") {
      throw new ToolExecutionError(
        "ROLE_FORBIDDEN",
        `Critical tool ${tool.name} requires explicit domain verification`,
      );
    }

    if (tool.requiresApproval && context.confirmed !== true) {
      throw new ToolExecutionError(
        "APPROVAL_REQUIRED",
        `${tool.name} requires explicit confirmation`,
      );
    }
  },
};

export interface ToolLifecycleHooks {
  beforeTool?: (call: {
    callId: string;
    name: string;
    context: ToolContext;
  }) => Promise<void> | void;
  afterTool?: (
    call: { callId: string; name: string; context: ToolContext },
    output: unknown,
  ) => Promise<void> | void;
  onToolError?: (
    call: { callId: string; name: string; context: ToolContext },
    error: Error,
  ) => Promise<void> | void;
}

function generateCallId(): string {
  return crypto.randomUUID();
}

export async function executeTool<TOutput = unknown>(
  registry: AgentToolRegistry,
  name: ToolName,
  input: unknown,
  options: {
    context: ToolContext;
    hooks?: ToolLifecycleHooks;
  },
): Promise<TOutput> {
  const { context, hooks } = options;
  const tool = registry[name];
  const callId = generateCallId();
  const call = { callId, name, context };

  if (!tool) {
    throw new ToolExecutionError("TOOL_NOT_FOUND", `Unknown tool: ${name}`);
  }

  let parsedInput: unknown;
  try {
    parsedInput = await tool.inputSchema.parseAsync(input);
  } catch (error) {
    const err = new ToolExecutionError(
      "INVALID_ARGUMENTS",
      `Invalid arguments for tool ${name}`,
      { cause: error },
    );
    await runOnError(hooks, call, err);
    throw err;
  }

  try {
    defaultToolPolicy.authorize(tool as AgentTool<unknown, unknown>, context);
  } catch (error) {
    await runOnError(hooks, call, error as Error);
    throw error;
  }

  if (hooks?.beforeTool) {
    try {
      await hooks.beforeTool(call);
    } catch (error) {
      const err = new ToolExecutionError(
        "HOOK_REJECTED",
        `beforeTool hook rejected tool ${name}`,
        { cause: error },
      );
      await runOnError(hooks, call, err);
      throw err;
    }
  }

  let output: unknown;
  try {
    output = await tool.execute(parsedInput, context);
  } catch (error) {
    let err: Error;
    if (error instanceof ToolExecutionError) {
      err = error;
    } else {
      err = new ToolExecutionError(
        "TOOL_FAILED",
        `Tool ${name} failed during execution`,
        { cause: error },
      );
    }
    await runOnError(hooks, call, err);
    throw err;
  }

  if (hooks?.afterTool) {
    try {
      await hooks.afterTool(call, output);
    } catch (error) {
      console.warn(
        `[telemetry-fail] afterTool hook failed for tool ${name}:`,
        error,
      );
    }
  }

  return output as TOutput;
}

async function runOnError(
  hooks: ToolLifecycleHooks | undefined,
  call: { callId: string; name: string; context: ToolContext },
  error: Error,
) {
  if (hooks?.onToolError) {
    try {
      await hooks.onToolError(call, error);
    } catch (hookError) {
      console.warn(
        `[telemetry-fail] onToolError hook failed for tool ${call.name}:`,
        hookError,
      );
    }
  }
}

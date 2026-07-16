# Governed Tool Orchestration: Implementation Specification

## Objective

Create one tool-execution boundary for the sales agent. The boundary validates
input, evaluates policy and approval requirements, runs lifecycle hooks, calls
the tool, and returns an auditable result. It replaces direct runtime calls to
`tool.execute()` and the debug-only `wrapRegistryForTrace` wrapper.

This work is a refactor of execution governance. It does **not** replace the
deterministic intent router with LLM planning, change checkout boundaries, or
introduce shell execution.

## Scope

### In scope

- Zod schemas and metadata on every registered agent tool.
- A typed `ToolContext` containing caller/session identity and confirmation
  state.
- A central executor with validation, role/risk policy, approval checks and
  hooks.
- Migration of all pipeline callers to the executor.
- Trace integration through hooks, with tests for the lifecycle and failures.

### Out of scope

- Generic command execution, `execFile`, shell tools or model-controlled URLs.
- Supabase JWT verification and a production Langfuse integration; both are
  adapters that can be added after the core contract is stable.
- Replacing intent routing or enabling LLM-selected write tools.
- The TinyFish migration, which belongs to the architecture-evaluation issue.

## Current state

`AgentTool` currently contains `name`, `description`, `execute(input)` and an
optional `requiresConfirmation` flag. `guardedToolExecutor.ts` checks the
confirmation flag, but lacks schema validation, role policy, hook lifecycle and
caller context. `runtime.ts` creates a wrapped registry only to produce debug
traces, leaving the normal execution path without common observability.

## Proposed contract

```ts
type ToolRiskLevel = "read" | "write" | "critical";

type ToolContext = {
  userId?: string;
  sessionId: string;
  roles: readonly string[];
  confirmed?: boolean;
  requestId?: string;
};

type AgentTool<TInput, TOutput> = {
  name: ToolName;
  description: string;
  inputSchema: z.ZodType<TInput>;
  riskLevel: ToolRiskLevel;
  allowedRoles: readonly string[];
  requiresApproval: boolean;
  execute(input: TInput, context: ToolContext): Promise<TOutput>;
};
```

`requiresConfirmation` may be supported temporarily as a deprecated alias only
while existing tests and factories are migrated. The executor—not the
intent handler or individual tool—owns validation and policy enforcement.

## Execution sequence

```mermaid
sequenceDiagram
  participant Caller as Pipeline
  participant Exec as executeTool
  participant Hook as Tool hooks
  participant Tool as Registered tool

  Caller->>Exec: name, raw input, ToolContext
  Exec->>Exec: find tool + parse input
  Exec->>Exec: role, risk and approval checks
  Exec->>Hook: beforeTool(call)
  Hook-->>Exec: continue / reject
  Exec->>Tool: execute(valid input, context)
  Tool-->>Exec: output
  Exec->>Hook: afterTool(call, output)
  Exec-->>Caller: output
  Note over Exec: on validation, policy or tool error: onToolError(call, error)
```

Hook errors must be fail-closed for `beforeTool` (the tool does not run) and
fail-open-but-recorded for `afterTool`/`onToolError` so telemetry downtime
does not mask the original result or error.

## Policy defaults

| Tool group                                                | Risk       | Roles                        | Approval                                                                                |
| --------------------------------------------------------- | ---------- | ---------------------------- | --------------------------------------------------------------------------------------- |
| Product, pricing, stock, promotions, RAG and image search | `read`     | `customer`, `agent`, `admin` | No                                                                                      |
| Add/remove cart, event recording, handoff                 | `write`    | `customer`, `agent`, `admin` | Yes for cart mutations; no for telemetry only if it carries no user-visible side effect |
| Future account, order or payment actions                  | `critical` | explicitly allowlisted       | Yes, plus a domain-specific verification step                                           |

For the initial migration, runtime supplies `roles: ["customer"]` unless an
authenticated role is already available. Role values are a boundary contract,
not proof of identity; JWT claim verification is a separate follow-up.

## Implementation plan

1. Add tool contract types and a `ToolExecutionError` with stable codes:
   `TOOL_NOT_FOUND`, `INVALID_ARGUMENTS`, `ROLE_FORBIDDEN`,
   `APPROVAL_REQUIRED`, `HOOK_REJECTED`, `TOOL_FAILED`.
2. Replace `guardedToolExecutor.ts` with the central executor (or retain its
   filename while exporting the new contract) and define injectable hooks.
3. Update the registry and each tool factory with schema, risk, roles and the
   context-aware execute signature. Keep implementations behaviour-preserving.
4. Update `intentHandler.ts`, context helpers and any other callers to pass a
   `ToolContext`; search the repository for direct `.execute(` calls and leave
   only tests/tool-unit boundaries where justified.
5. Move trace recording from `wrapRegistryForTrace` into runtime-provided
   hooks. Record start/end time, tool name, outcome and safe error code; do not
   record raw customer data or sensitive arguments.
6. Update cart confirmation flow to pass `confirmed: true` only after the
   existing product-action control has received explicit customer confirmation.
7. Add tests and run the acceptance commands below.

## Test plan and acceptance criteria

- Unit: invalid input does not call a tool; allowed roles run; forbidden roles
  do not run; approval requirement blocks writes; hook order is deterministic;
  `onToolError` sees validation/policy/tool failures.
- Integration: runtime debug trace includes successful and failed tool calls
  without wrapping/replacing registry functions.
- Regression: cart confirmation still prevents unconfirmed mutation; existing
  product discovery, recommendation, image and RAG tests pass.

Required commands:

```bash
pnpm eval:agent
pnpm vitest run src/tests/server/agent/toolRegistry.test.ts src/tests/server/agent/runtime.test.ts src/tests/server/agent/pipeline/intentHandler.test.ts
```

The issue is complete only when these commands pass, direct production-path
`tool.execute` calls have been eliminated, and the new error codes and hook
behaviour are covered by tests.

## Rollout and rollback

Ship the executor behind a runtime flag if the migration cannot be completed in
one release. During the flag period, run both trace formats only if their events
are clearly versioned. Roll back by switching to the existing executor path;
do not remove the old path until the evaluation baseline is met in production.

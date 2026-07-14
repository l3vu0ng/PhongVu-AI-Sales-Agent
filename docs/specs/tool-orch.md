# Tool Orchestration Architecture Implementation Plan

## Goal Description

The objective is to align the `PhongVu-AI-Sales-Agent` tool execution pipeline with the recommended secure orchestration architecture. The model should never execute raw shell commands, and we must implement a controlled execution environment with robust hooks (`beforeTool`, `afterTool`, `onToolError`), schema validation, and access policies.

Our agent currently uses direct `execute(input)` calls and hardcoded tracing wrappers. We will refactor this to use a strict `executeTool` pipeline that enforces validation and lifecycle hooks.

## User Review Required

> [!IMPORTANT]
>
> - Do you want to enforce `allowedRoles` strictly right now (e.g., using Supabase auth tokens), or should we mock a default role for the agent session context for now?
> - Should we integrate **Langfuse** tracking directly inside these `beforeTool`/`afterTool` hooks (replacing the manual tracing wrapper in `runtime.ts`)?
> - For shell scripts, the document mentions we shouldn't use them for sales agents, but if you have a specific use case (e.g., `scrape_competitor_prices`), let me know if it requires a secure `execFile` implementation or if we are keeping it as a domain service API.

## Proposed Changes

### Tool Interfaces & Core Architecture

#### [MODIFY] `src/server/agent/toolRegistry.ts`

- Upgrade `AgentTool` (or `ToolDefinition`) to require:
  - `inputSchema`: Zod schema for argument validation.
  - `riskLevel`: `"read" | "write" | "critical"`.
  - `allowedRoles`: Array of strings (e.g. `["user", "admin"]`).
  - `requiresConfirmation` (already exists, rename to `requiresApproval`).
- Update the execute signature to `execute: (input: TInput, context: ToolContext) => Promise<TOutput>`.
- Define `ToolContext` with `userId`, `roles`, and `sessionId`.

### Orchestrator Pipeline

#### [NEW] `src/server/agent/toolExecutor.ts`

- Implement the centralized `executeTool` function:
  1. Lookup tool in registry.
  2. Perform Policy Check (Risk & Role matching).
  3. Validate arguments using `tool.inputSchema.parse(rawInput)`.
  4. Trigger `hooks.beforeTool`.
  5. Execute the tool implementation.
  6. Trigger `hooks.afterTool` and return result.
  7. Handle failures via `hooks.onToolError`.
- Define the `ToolHooks` interface.

### Integrating the Hooks in Runtime

#### [MODIFY] `src/server/agent/runtime.ts`

- Update the tracing logic. Replace `wrapRegistryForTrace` with the native `ToolHooks` implementation.
  - `beforeTool`: `trace.toolCalls.push(...)`, validate rate limits/auth.
  - `afterTool`: Record end time, mark as `ok: true`.
  - `onToolError`: Record end time, capture error message.
- Update `handleIntent` and other pipeline handlers to call `executeTool` rather than directly invoking `tool.execute()`.

### Updating Existing Tools

#### [MODIFY] `src/server/agent/tools/*.ts`

- Update all tool factories (e.g. `createSearchProductsTool`, `createAddToCartTool`) to conform to the new `AgentTool` type.
- Wrap their inputs with Zod schemas.
  - E.g., `search_products` gets a Zod schema validating `priceMax`, `useCases`, etc.
- Assign `riskLevel` (`"read"` for search, `"write"` for cart modifications).
- Assign `allowedRoles`.

## Verification Plan

### Automated Tests

- Run `pnpm eval:agent` to ensure all 5 core evaluations still pass.
- Run `vitest run src/tests/server/agent/toolRegistry.test.ts` (if exists) and `runtime.test.ts`.

### Manual Verification

- Ask the user to query the agent to add something to the cart to verify that the validation and `beforeTool`/`afterTool` hooks trigger correctly and enforce the role.

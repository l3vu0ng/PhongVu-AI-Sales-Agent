# Architectural Review & Evaluation: PhongVu AI Sales Agent

## Executive summary

The current agent is a safe, deterministic sales workflow rather than a fully
agentic system. That is a reasonable starting point for cart and checkout
flows, but the boundaries between intent routing, state recovery, tool
execution, and external browsing are currently implicit. This makes new
capabilities costly to add and makes failures difficult to diagnose.

The recommended direction is **not** a big-bang replacement of the regex
router with an LLM. First establish one governed tool-execution boundary and
one explicit session-state boundary. Once evaluations prove equivalent or
better behaviour, introduce model tool-calling behind a feature flag for
selected read-only tasks.

## Verified current architecture

```mermaid
flowchart LR
  U[Customer message / attachment] --> R[routeChatIntent\nregex + extraction]
  R --> M[ManagementOrchestrator\noptional URL automation]
  R --> H[handleIntent]
  H --> G[guardedToolExecutor\nconfirmation gate]
  G --> T[Tool registry]
  T --> C[Commerce / RAG / ZenRows]
  M --> E[External evidence]
  C --> A[Action result]
  E --> A
  A --> L[LLM response generator]
  L --> U
  S[(Conversation agent context)] --> H
```

Evidence from the codebase:

- `pipeline/intentRouter.ts` chooses a deterministic intent before tools run.
- `pipeline/intentHandler.ts` turns the intent into fixed tool calls and
  returns a pending cart action rather than immediately mutating a cart.
- `guardedToolExecutor.ts` already blocks a tool marked
  `requiresConfirmation` unless it receives `confirmed: true`.
- `runtime.ts` wraps the registry only in debug mode to collect a reasoning
  trace; normal execution does not have a shared lifecycle-hook boundary.
- `orchestrators/management.ts` invokes TinyFish only when the message has a
  URL **and** a matching browse/extract-style trigger word. Its result is
  appended as evidence after the main action handler completes.

## Primary risks and architectural smells

| Area                  | Current issue                                                                                                    | Consequence                                                                                          | Priority |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------- |
| Tool governance       | Tools accept arbitrary runtime input and their `execute` signature has no caller context.                        | Validation, authorization, auditing and rate limits cannot be consistently enforced.                 | P0       |
| State consistency     | Context hydration, preference recovery and context writes are spread across runtime, handler and adapter layers. | Follow-up references can become stale; write failures have unclear recovery semantics.               | P0       |
| URL automation        | TinyFish is an orchestration side path, not a normal governed tool.                                              | It has a different policy, trace and failure path from catalog/RAG tools.                            | P1       |
| Intent routing        | Regex is the only planner.                                                                                       | Natural follow-ups and multi-step requests are brittle; adding intents expands branching complexity. | P1       |
| Observability         | Tracing is implemented by replacing tool functions in debug mode.                                                | Production auditing and error classification are incomplete.                                         | P1       |
| Repository boundaries | `src/infrastructues` is misspelled and core/domain ownership is not documented.                                  | Imports and migration work become harder to reason about.                                            | P2       |

## Target design and invariants

```mermaid
flowchart LR
  U[Customer message] --> P[Planner\ndeterministic first; LLM optional]
  P --> X[executeTool]
  X --> V[Schema validation]
  V --> Q[Policy + approval]
  Q --> H[Lifecycle hooks]
  H --> T[Typed tools]
  T --> R[Result + evidence]
  R --> P
  R --> G[Response generator]
  SS[SessionState service] <--> P
```

The target must preserve these invariants:

1. The model never receives shell access or an arbitrary network primitive.
2. Every side-effecting tool requires explicit approval at the product-action
   boundary; an LLM request is never approval by itself.
3. Every tool call has validated input, caller/session context, an auditable
   outcome, and a stable error category.
4. Catalog data remains the source of truth for Phong Vu products; external
   browsing is supplemental evidence with a source URL and timestamp.
5. Existing deterministic flows remain available as a rollback path until the
   evaluation suite establishes parity.

## Phased implementation roadmap

### Phase 0 — establish baselines (P0)

- Record current evaluation scores, latency, tool error rate and cart
  confirmation behaviour.
- Add test cases for ambiguous references (for example, “lấy con đầu tiên”),
  context-write failure, invalid tool arguments, unauthorized callers and URL
  automation timeouts.
- Define a versioned trace/event schema before adding more instrumentation.

**Exit criteria:** a repeatable baseline command and a documented acceptance
matrix exist; no proposed refactor is measured only by manual chat testing.

### Phase 1 — governed tools and state boundary (P0)

- Implement the design in `tool-orch.md`: schema validation, policy checks,
  lifecycle hooks and typed caller context at one `executeTool` boundary.
- Introduce a `SessionState` service responsible for hydration, merging and
  persistence. Keep recovery behaviour explicit when persistence fails.
- Migrate existing tools without changing user-visible intent semantics.

**Exit criteria:** no production pipeline code calls `tool.execute(...)`
directly; cart confirmation and existing evaluation behaviour are preserved.

### Phase 2 — unify external information access (P1)

- Make TinyFish a read-only `browse_and_extract` tool, with URL allow/deny
  policy, timeout, output-size limit and source attribution.
- Route it through the same executor and trace hooks as the other tools.
- Do not use browser results to mutate cart, checkout or customer data.

**Exit criteria:** TinyFish calls are visible in the standard trace and a
failed browse call degrades to an explanatory response, not a failed chat.

### Phase 3 — constrained model planning (P1)

- Expose only read-only tools to an LLM planner initially, behind a feature
  flag and with the deterministic router as fallback.
- Require structured plans and validate every model-supplied tool call through
  the same executor.
- Gradually add low-risk follow-up resolution after offline evaluation and
  shadow-mode comparison.

**Exit criteria:** the enabled cohort meets or exceeds the baseline quality
threshold without increased unauthorized calls, confirmation bypasses or P95
latency beyond the agreed budget.

### Phase 4 — repository cleanup (P2)

- Rename `src/infrastructues` to `src/infrastructure` in a dedicated,
  mechanical change.
- Document domain, application, infrastructure and API ownership; avoid mixing
  this rename with behaviour changes.

## Decisions required before implementation

These defaults keep the first two implementation issues unblocked:

| Decision          | Recommended default                                                                                    | Revisit when                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Role source       | Pass a default `customer` role in a typed `ToolContext`; wire verified Supabase claims in a follow-up. | Real staff/admin-only tools are introduced.              |
| Tracing           | Implement hooks with the current in-memory debug trace first; make Langfuse an optional adapter.       | A production observability backend is approved.          |
| External browsing | Use a domain-service/SDK tool only; no shell or generic `execFile`.                                    | A vetted operational automation use case exists.         |
| LLM planner       | Feature-flagged and read-only first.                                                                   | Offline and shadow evaluations meet acceptance criteria. |

## Acceptance matrix

| Scenario                           | Expected result                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| Invalid tool input                 | Tool implementation is not invoked; caller receives a safe, typed error.                    |
| Cart mutation without confirmation | Rejected before execution; no cart write occurs.                                            |
| Unauthorized role                  | Rejected before execution and captured in trace/audit event.                                |
| Tool throws                        | `onToolError` records a classified failure; the chat returns a safe fallback.               |
| Context persistence fails          | Current-turn response remains useful; recovery strategy is recorded and tested.             |
| TinyFish times out/fails           | No checkout/cart mutation; response states that external information could not be verified. |
| Existing golden paths              | `pnpm eval:agent` remains at or above baseline.                                             |

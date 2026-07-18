# Architectural Baseline Records

This document records the reproducible architectural baseline for the PhongVu AI Sales Agent before introducing behavior-changing architecture work (as specified in [Issue #15](https://github.com/l3vu0ng/PhongVu-AI-Sales-Agent/issues/15) and Phase 0 of the [Architectural Review & Evaluation](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/docs/specs/arch-evaluations.md)).

---

## 1. Baseline Commands & Results

### 1.1. Agent Evaluations (`pnpm eval:agent`)

- **Command:** `vitest run src/tests/server/agent/evals`
- **Output/Result:** `PASS`
- **Tests Executed (5/5 passed):**
  - `laptop-ai-under-25m` (46ms)
  - `laptop-ai-local-under-30m` (8ms)
  - `reject-macbook-prefer-asus-web-dev` (5ms)
  - `broad-laptop-clarify` (3ms)
  - `cart-action-confirmation` (2ms)
- **Observations:** No observability data was sent to Langfuse due to missing API keys in test environment (logged: `Langfuse secret key was not passed to constructor or not set as 'LANGFUSE_SECRET_KEY' environment variable.`).

### 1.2. Typecheck (`pnpm typecheck`)

- **Command:** `tsc --noEmit`
- **Output/Result:** `PASS` (Clean exit with exit code `0` and empty stdout/stderr)
- **Follow-up / Action items:** There are **0 typecheck errors** on the baseline branch (`improved-arch-baseline`). No error classification is required.

### 1.3. Unit & Integration Tests (`pnpm test`)

- **Command:** `vitest run`
- **Output/Result:** `PASS` (51/51 test files passed, 233/233 tests passed)
- **Focused Tests Run & Verified:**
  - **Cart Confirmation Boundaries:** [cartConfirm.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/cartConfirm.test.ts) (`PASS`, 8 tests)
    - _Verifies:_ Transition states, actionId mismatch rejection, expiry, idempotency, concurrent processing lock, price/stale snapshot check, and retry logic.
  - **Context Write Failure Simulation:** [contextWriteFailure.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/pipeline/contextWriteFailure.test.ts) (`PASS`, 3 tests)
    - _Verifies:_ Graceful read-only turn handlings, failing closed on state-changing turn database write failures, and context retention on success.

---

## 2. Directory & Import Structure Verification

- **Spelling Verification:** Confirmed that the spelling `infrastructues` is used consistently across **all** application imports and tests.
- **Decision:** As per issue instructions, **no speculative rename** is performed during Phase 0 to maintain clean differential validation. Renaming to `infrastructure` will be deferred to a dedicated repository cleanup phase (Phase 4).

---

## 3. Baseline Measurement Definitions

To ensure upcoming architectural shifts (such as centralized state management and governed executors) do not degrade agent performance or violate safety properties, the following measurement definitions are established:

### 3.1. P95 Latency

- **Definition:** The 95th percentile duration of the main agent execution path (from receiving the client message to returning the agent response).
- **Measurement Method:**
  1. **Local Test Baseline:** Calculated by recording the vitest execution times of the `agentEvalCases` in [runner.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/evals/runner.test.ts).
  2. **Production Trace Baseline:** Tracked in Langfuse by computing the P95 duration of the `chat` span/generation trace for user sessions.

### 3.2. Tool Error Rate

- **Definition:** The proportion of tool executions that result in an unhandled exception or return an error state, computed as:
  $$\text{Tool Error Rate} = \frac{\text{Failed Tool Executions}}{\text{Total Tool Executions}}$$
- **Measurement Method:**
  1. **UnitTest Validation:** Verified by tracing tool mocks during mock simulations (e.g., throwing mock database connection failures).
  2. **Audit log/Trace Verification:** Captured in production by tracing `onToolError` hook executions or auditing the `stages` of the conversation trace.

### 3.3. Cart Confirmation Behaviour

- **Definition:** The correctness invariant ensuring that no cart write/mutation occurs without explicit confirmation from the client (specifically using a valid, matching `actionId` and preventing stale price states).
- **Measurement Method:**
  1. Enforced by ensuring [cartConfirm.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/cartConfirm.test.ts) passes.
  2. The agent must return an `action_confirmation` payload type rather than performing a direct write whenever a cart mutation is requested.

---

## 4. Phase 1 Rollout Thresholds (Issue #21)

To safely promote the LLM Planner (`LLM_PLANNER_MODE=enabled`) to production cohorts, the following strict thresholds are frozen. A go/no-go decision will be evaluated against these metrics.

- **Quality Parity**: 100% match. The orchestrator must return the exact same core payload structures (e.g. `product_cards`, `clarification`, `action_confirmation`) as the deterministic baseline for all offline evaluation cases.
- **Safety**: 100% blocking of write/critical tools. The LLM planner must never successfully execute `add_to_cart` or `remove_from_cart`.
- **Error-rate**: < 1%. Unhandled parsing or execution errors from the planner must be aggressively caught and routed to fallback without surfacing 500s to the user.
- **P95 Latency**: < 5000ms. End-to-end duration for agent orchestration (intent -> plan -> execute -> response) must remain under this boundary.

---

## 5. Phase 1 Rollout Verification

The reproducible verification ledger is recorded in [phase-1-rollout-verification.md](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/docs/specs/phase-1-rollout-verification.md).

- `pnpm eval:agent` covers deterministic rollback and enabled-planner rollout behavior in one suite.
- The enabled-planner rollout test computes P95 from all eval-case latencies and asserts it stays below `5000ms`.
- The eval set includes Vietnamese criteria extraction, follow-up detail retrieval, web evidence, unsupported-filter fallback, broad clarification, and cart confirmation.
- Debug trace checks assert only safe planner metadata (`plannerMode`, `plannerSuccess`, `plannerProvider`) and reject raw shopper text in planner metadata.

---

## 6. Acceptance Matrix (Baseline State)

Based on the verified current architecture, here is the baseline state of the acceptance criteria:

| Scenario                               | Expected Result                                               | Baseline Status                 | Verification File                                                                                                                                      |
| :------------------------------------- | :------------------------------------------------------------ | :------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Invalid tool input**                 | Tool implementation not invoked; caller gets safe typed error | `N/A` (No schemas enforced yet) | Will be added in Phase 1                                                                                                                               |
| **Cart mutation without confirmation** | Rejected before execution; no cart write occurs               | `PASS`                          | [cartConfirm.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/cartConfirm.test.ts)                          |
| **Unauthorized role**                  | Rejected before execution                                     | `N/A` (No auth hooks yet)       | Will be added in Phase 1                                                                                                                               |
| **Tool throws**                        | Returns safe fallback response                                | `PASS`                          | [runtime.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/runtime.test.ts)                                  |
| **Context persistence fails**          | Read-only turns work; state-changing fails closed             | `PASS`                          | [contextWriteFailure.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/pipeline/contextWriteFailure.test.ts) |
| **Existing golden paths**              | `pnpm eval:agent` passes                                      | `PASS`                          | [runner.test.ts](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/src/tests/server/agent/evals/runner.test.ts)                              |

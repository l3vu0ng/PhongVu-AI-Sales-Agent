# Phase 1 Rollout Verification

Date: 2026-07-18

Branch: `improved-arch-baseline`

Base: `origin/dev` (`bd33ba5fb2d30dff9219d38e68b283fd37f9b3f7`)

Verification worktree start: `d7e110c` plus the follow-up rollout-gate corrections in this change.

## Commands

| Command                                                                                                                                                                                                                                                     | Result | Evidence                                                                                                                                                                                               |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                                                                                                                                                                                                                                            | PASS   | `tsc --noEmit` exited `0`.                                                                                                                                                                             |
| `pnpm eval:agent`                                                                                                                                                                                                                                           | PASS   | `1` file, `9` tests. Covers deterministic cases plus enabled-planner aggregate P95, safe trace metadata, Vietnamese criteria, follow-up, web evidence, cart fallback, and unsupported-filter fallback. |
| `pnpm test src/tests/server/agent/orchestrators/llmPlanner.test.ts src/tests/server/agent/tools/browseAndExtractTool.test.ts src/tests/server/agent/runtime.test.ts src/tests/server/agent/cartConfirm.test.ts src/tests/server/agent/toolRegistry.test.ts` | PASS   | `5` files, `54` tests. Covers planner read-only policy, browse safety, runtime fallback, cart confirmation, and tool registration.                                                                     |
| `pnpm lint`                                                                                                                                                                                                                                                 | PASS   | ESLint exited `0`.                                                                                                                                                                                     |
| `pnpm format:check`                                                                                                                                                                                                                                         | PASS   | Prettier reported all matched files use project style.                                                                                                                                                 |
| `pnpm test`                                                                                                                                                                                                                                                 | PASS   | `53` files, `252` tests.                                                                                                                                                                               |
| `pnpm build`                                                                                                                                                                                                                                                | PASS   | Next.js production build completed.                                                                                                                                                                    |

## Rollout Gate Evidence

- **Quality parity:** `pnpm eval:agent` asserts the same core payload expectations in deterministic and enabled-planner modes for Vietnamese buying criteria, follow-up detail retrieval, web evidence, unsupported filters, clarification, and cart confirmation.
- **Safety:** Planner tests reject write tools; evals verify cart actions remain `action_confirmation` payloads and planner fallback handles write requests.
- **Error rate:** Invalid JSON, invalid/write plans, missing executor, and tool execution failures return `undefined` from the planner and route to deterministic handling rather than surfacing chat failures.
- **P95 latency:** The enabled-planner eval suite records every case latency and asserts computed P95 is below `5000ms`.
- **Diagnostic trace metadata:** Debug trace metadata records `plannerMode`, `plannerSuccess`, and `plannerProvider` without storing raw shopper text.
- **Rollback:** `LLM_PLANNER_MODE=off` is tested across the full eval set and preserves deterministic behavior.

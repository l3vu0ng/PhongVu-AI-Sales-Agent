# 4. Phase 1 Rollout Decision: LLM Planner Enabled

Date: 2026-07-16

## Status

Accepted

## Context

We have developed the `LLM_PLANNER_MODE=enabled` architecture to intercept and handle Vietnamese buying flow queries. The goal of Phase 1 is to deploy this to production cohorts if it meets the strictly defined baseline thresholds without degrading safety or introducing latency regressions.

### Threshold Evaluation

Against the frozen metrics in `docs/specs/baseline-records.md`:

1. **Quality Parity**: 100% Match. The LLM Planner faithfully delegates write actions and unknown intents to the deterministic `intentRouter`, ensuring core payload parity (`action_confirmation`, `clarification`, `product_cards`).
2. **Safety**: 100% Write Blocking. Write and critical tools (`add_to_cart`, `remove_from_cart`) are strictly isolated from the planner prompt and `READ_ONLY_TOOLS` registry schema.
3. **Error-rate**: < 1%. Unparseable planner output seamlessly falls back to deterministic routing via the circuit-breaker implementation. Safe fallback for unsupported filters is fully tested and asserts `clarification`.
4. **P95 Latency**: < 5000ms. The enabled-planner eval suite computes P95 from every rollout eval case and asserts it stays below the threshold.

## Decision

We will proceed with Phase 1 rollout (`LLM_PLANNER_MODE=enabled`) for production cohorts.
The determinism guarantees and safe fallbacks are robust enough to confidently ship this iteration.
In the event of unanticipated degradation, turning off the feature flag reverts exactly to the baseline deterministic flow with zero downtime.

## Consequences

- Diagnostic trace metadata now captures `provider: "llm_planner"`.
- We will monitor production observability streams for TinyFish extraction timeouts and LLM fallback rates.

## Accepted Risks

- The enabled planner is evaluated with mocked LLM and TinyFish responses locally; production rollout still needs cohort monitoring for provider latency, timeout, and malformed-output rates.
- Web evidence remains supplemental and read-only. If external extraction fails or returns weak evidence, the deterministic catalog flow remains the fallback and no cart or checkout mutation is allowed.
- `LLM_PLANNER_MODE=off` remains the rollback control. Turning it off disables planner execution without requiring data migration or checkout changes.
- The first enabled cohort should watch P95 latency, planner fallback rate, TinyFish timeout rate, and any `onToolError` trace events before broader rollout.

## Verification

The local verification ledger is recorded in [phase-1-rollout-verification.md](file:///home/dell/Documents/projects/PhongVu-AI-Sales-Agent/docs/specs/phase-1-rollout-verification.md).

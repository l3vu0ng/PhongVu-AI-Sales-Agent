# 07 — Close rollout gates and remaining search gaps

**What to build:** Turn the already-implemented structured search criteria work and the new architecture changes into a measurable rollout gate with evals, trace metadata, and clear pass/fail checks.

**Blocked by:** 03 — Harden context persistence and side-effect safety; 04 — Route tools through validated executor hooks; 06 — Add feature-flagged LLM tool planner.

**Status:** ready-for-agent

- [ ] Structured criteria extraction, reranking, and recommendation behavior are covered by stable eval cases for Vietnamese buying prompts.
- [ ] Debug traces show enough criteria and tool metadata to explain why a recommendation or web-evidence answer happened.
- [ ] Remaining adapter gaps for optional structured filters are either implemented or explicitly deferred with tests proving safe fallback behavior.
- [ ] The final launch gate includes typecheck, focused unit tests, core agent evals, and context safety tests.
- [ ] The rollout can be disabled or reverted without breaking the existing deterministic sales flow.

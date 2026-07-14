# 06 — Add feature-flagged LLM tool planner

**What to build:** Introduce an agentic tool-planning path behind a feature flag for a narrow read-only buying flow, while keeping the deterministic router as the fallback. The goal is to prove LLM tool selection safely before replacing broad regex routing.

**Blocked by:** 03 — Harden context persistence and side-effect safety; 05 — Make TinyFish a controlled web evidence tool.

**Status:** ready-for-agent

- [ ] The feature-flagged path can choose among catalog search, recommendation, comparison, product detail, and web evidence tools for read-only sales questions.
- [ ] The deterministic router remains available as a fallback when the planner fails, is disabled, or attempts an unsupported action.
- [ ] Planner output is schema-validated and executed only through the controlled tool executor.
- [ ] State-changing actions are not autonomously executed by the first planner slice.
- [ ] Evals compare the planner path against the existing router on representative Vietnamese product-discovery prompts.

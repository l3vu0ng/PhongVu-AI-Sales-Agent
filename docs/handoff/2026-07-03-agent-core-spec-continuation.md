# Handoff: Agent-Core Spec Continuation

**Date**: 2026-07-03  
**Workspace**: `E:\AABW_RetailTrack`  
**Next-session purpose**: Continue from the updated agent-core product/architecture documents and move toward implementation planning or pitch/spec refinement.

## Current State

The project is still documentation/spec-first. No application code has been scaffolded yet.

Primary artifacts to read instead of duplicating here:

- `GEMINI.md`
- `docs/superpowers/specs/2026-07-03-phongvu-ai-sales-agent-design.md`

Current git state at handoff time:

- `GEMINI.md` is untracked/modified in the working tree.
- `docs/` is untracked and contains the design spec plus this handoff.
- `.agent/` and `.codegraph/` are also untracked; treat them as local/generated unless the user says otherwise.
- No staging or commit has been performed.

## Decisions Already Captured

The user wanted the project to be positioned as a real consumer-capable AI sales agent, not a simple hackathon chatbot.

Key decisions captured in the docs:

- Agent is the core runtime, not a side chatbot.
- Consumer buying flows must go through frontend agent hooks/client and backend Agent Runtime API.
- Product/search/cart/stock/promotion modules are internal tool adapters, not public consumer bypass APIs.
- Frontend must not call product/search/cart/price/stock/promotion APIs directly for agent-assisted buying flows.
- Product facts are grounded through company data, RAG indexes, structured tools, and freshness metadata. Do not describe the system as fine-tuning an LLM to memorize dynamic product facts.
- Phase 0 must choose Backend Integration Mode A/B/C: official API/feed, structured CSV/DB export, or simulated backend.
- Tier 1 FAQ/policy cache must be grounded with evidence/source/version/TTL; no model-only policy cache.
- MVP personalization uses session preference memory, lightweight reranker, reason codes, and event signals. Login is not required for MVP personalization.
- Minimal Ops/Sales handoff inbox is required before a full admin console.
- Cart/checkout actions require explicit confirmation; checkout is deep link/handoff unless real order APIs are available.

## Important Review Context

The user supplied an external-style assessment comparing the problem statement with the docs. The useful takeaways were incorporated:

- Clarify seamless backend integration risk.
- Make API/feed/CSV/simulated backend modes explicit.
- Explain auto-add-to-cart as action after confirmation for trust/safety.
- Add lightweight recommendation/personalization to satisfy the AI technology pillar.
- Add Ops/Sales surface earlier through a minimal handoff inbox.
- Ensure Tier 1 FAQ/policy answers are grounded rather than free-form cached LLM output.
- Split dynamic production facts conceptually into prices, stock snapshots, promotion-products, and product events.

## Suggested Skills

For the next session, consider invoking:

- `superpowers:writing-plans` if the user wants an implementation plan from the updated spec.
- `superpowers:test-driven-development` before implementing backend/agent/tool behavior.
- `superpowers:systematic-debugging` if scaffold/build/test failures appear.
- `design-taste-frontend` and `high-end-visual-design` before implementing UI.
- `openai-docs` if model/API choices, Responses API/tool-calling patterns, or OpenAI implementation details need current official references.
- `codex-security:security-scan` or `codex-security:security-diff-scan` later if real API keys, user data, checkout/cart actions, or ingestion pipelines are implemented.

## Recommended Next Steps

1. Ask the user whether the next session should focus on pitch/spec polish or implementation planning.
2. If planning implementation, first resolve Phase 0 choices:
   - Backend Integration Mode A/B/C.
   - MVP category focus.
   - Checkout integration level.
   - Event fields allowed for personalization/reranking.
   - Minimum handoff workflow expected for ops/sales.
3. Create an implementation plan that preserves the agent-core contract.
4. Avoid scaffolding a normal product CRUD app first. Start from Agent Runtime, internal tool adapters, data contracts, and frontend agent hooks.

## Cautions

- Do not revert unrelated user/generated files.
- Do not stage or commit unless the user asks.
- Do not include `.codegraph/` or `.agent/` in commits unless explicitly requested.
- Keep dynamic price/stock/promotion/warranty claims tool-grounded.
- Avoid saying the LLM is trained on changing product facts; use “grounded on company data” instead.

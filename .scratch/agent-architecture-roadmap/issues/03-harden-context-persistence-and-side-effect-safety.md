# 03 — Harden context persistence and side-effect safety

**What to build:** Make context persistence failures visible and safe, especially for cart or other side-effect actions. The agent should never pretend memory was saved, reuse stale product facts for critical actions, or execute a pending action from the wrong conversation.

**Blocked by:** 02 — Centralize agent sales state management.

**Status:** ready-for-agent

- [ ] Read-only turns can recover gracefully from context persistence problems without silently corrupting future turns.
- [ ] State-changing actions fail closed when conversation state, pending action, or ownership cannot be validated.
- [ ] Critical cart actions re-check current product availability and price instead of trusting old chat context.
- [ ] Duplicate or retried confirmation requests do not perform the same side effect twice.
- [ ] Tests cover persistence write failure, stale product data, expired confirmation, duplicate confirmation, and cross-conversation confirmation.

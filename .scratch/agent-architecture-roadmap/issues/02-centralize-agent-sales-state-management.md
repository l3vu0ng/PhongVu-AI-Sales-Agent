# 02 — Centralize agent sales state management

**What to build:** Give the sales agent one state-management boundary for preferences, pending actions, recent recommendations, failure count, and criteria updates, so multi-turn behavior is no longer spread across individual intent branches.

**Blocked by:** 01 — Recover green build after namespace migration.

**Status:** ready-for-agent

- [ ] Multi-turn product discovery still remembers budget, category, use case, rejected brands, and recent recommendation references.
- [ ] State updates follow explicit merge rules where newer clear user constraints override older inferred constraints.
- [ ] Intent handling code delegates state reads and writes through the central boundary instead of hand-merging state in many branches.
- [ ] Existing context retention regression tests pass, with added coverage for conflicting or updated shopper constraints.

# 01 — Recover green build after namespace migration

**What to build:** Finish the already-started infrastructure namespace migration so the app, server routes, agent runtime, and tests all resolve the same infrastructure modules again. This restores the project to a trustworthy baseline before deeper agent architecture changes continue.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] All remaining references to the old misspelled namespace are migrated or intentionally bridged.
- [ ] The app typecheck passes without module-resolution errors from the namespace move.
- [ ] Existing product, cart, chat, and agent tests that were blocked by missing imports can run again.
- [ ] The migration does not change runtime behavior beyond the namespace correction.

# 04 — Route tools through validated executor hooks

**What to build:** Replace direct tool execution with a controlled executor that validates inputs, applies risk and role policy, enforces confirmation requirements, and emits lifecycle hooks for tracing and errors.

**Blocked by:** 01 — Recover green build after namespace migration.

**Status:** ready-for-agent

- [ ] Every registered tool declares an input schema, risk level, allowed roles, and confirmation policy.
- [ ] Tool execution goes through one executor path that validates input before calling the tool implementation.
- [ ] Tool lifecycle hooks capture before, after, and error outcomes without changing successful tool behavior.
- [ ] Cart mutation tools still require explicit confirmation.
- [ ] Tool registry, runtime, and core agent eval tests pass through the new executor path.

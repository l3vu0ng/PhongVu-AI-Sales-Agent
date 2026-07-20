# 3. Unify external browsing as a read-only governed tool

Date: 2026-07-16

## Status

Proposed

## Context

The TinyFish URL automation capability was previously treated as an external orchestration side-path within `ManagementOrchestrator`, rather than a standard governed tool. This created inconsistencies in execution policies, execution tracing, and error handling compared to product catalog and database tools.

## Decision

- Refactor TinyFish web browsing and extraction as a standard `browse_and_extract` tool within the agent tool registry.
- Apply standard input schema validation, allowed domains safety policy, execution timeout (15s), and retry limits at the executor boundary.
- Route external URL queries through the central `executeTool` (bound executor) in `ManagementOrchestrator`.
- Enforce that the output of `browse_and_extract` is treated purely as read-only supplemental evidence. It must never be used to directly mutate the shopping cart or customer data.
- Ensure that tool execution errors or timeouts degrade gracefully by returning fallback evidence rather than crashing the chat turn.

## Consequences

- The `browse_and_extract` capability runs through the standard executor and is fully recorded in the central reasoning trace.
- Standard security policies (e.g., domain whitelists) are consistently enforced.
- System reliability is improved by decoupling third-party browser execution from the main sales orchestration turn lifecycles via graceful degradation.

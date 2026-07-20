# 2. Route all agent tools through validated executor hooks

Date: 2026-07-16

## Status

Proposed

## Context

Parent: ADR 1 (Issue #14). Depends on Issue #15.

## Decision

- Add ToolContext, risk levels, hooks and stable errors.
- Add schemas/policy metadata to a read tool and test the executor.
- Implement lookup → parse → policy/approval → before → execute → after; report all failures.
- Migrate every tool factory and production-path direct execution call.
- Move trace recording into hooks without logging sensitive arguments.
- Prove cart mutations require explicit confirmation.

## Consequences

No production path calls `tool.execute` directly and validation/policy/hooks are fully tested.

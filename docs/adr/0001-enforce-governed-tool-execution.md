# 1. Enforce governed tool execution with schemas, policy, approvals, and hooks

Date: 2026-07-16

## Status

Proposed

## Context

Tool execution currently lacks one common boundary for schema validation, policy, approval and lifecycle tracing. (From Issue #14)

## Decision

Deliver governed tool execution through a common executor boundary without changing deterministic intent-routing semantics.

Guardrails:

- No shell, generic command execution or model-controlled arbitrary URLs.
- Cart mutations retain explicit customer confirmation.
- TinyFish migration remains separate.

## Consequences

TBD

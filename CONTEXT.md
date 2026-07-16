# PhongVu AI Sales Agent Context

This context defines the ubiquitous language and core domain concepts for the PhongVu AI Sales Agent.

## Language
 
**SessionStateService**:
A service that manages state load, merge, and persistence logic across agent sessions.
_Avoid_: State manager, Session store

**AgentTool**:
A governed tool execution boundary for the sales agent that validates input, evaluates policies, and handles lifecycle hooks.
_Avoid_: Tool executor, Action handler

**ToolContext**:
A context object containing caller and session identity, as well as the confirmation state, passed into each `AgentTool`.
_Avoid_: Execution context, Request context

**ExtractedCustomerCriteria**:
A structured set of preferences, budget, and requirements extracted from a customer's natural language input.
_Avoid_: User preferences, Chat state

**LLM Planner**:
An orchestrator that uses a language model to analyze user queries and decide a sequence of read-only tool executions for the buying flow.
_Avoid_: AI Router, Step planner, Tool agent

**Shadow Mode**:
A feature-flagged state where the LLM Planner generates and logs plans asynchronously for metrics/telemetry verification without executing them.
_Avoid_: Offline planning, Passive planning

**Enabled Mode**:
A feature-flagged state where the LLM Planner actively runs its planned read-only tools and maps the outcomes back to the core response payloads.
_Avoid_: Active planning, Direct execution

**Fallback**:
The deterministic backup path that catches LLM Planner errors, invalid tool configurations, or write attempts and routes the execution back to the deterministic intent router.
_Avoid_: Circuit breaker, Failover
   
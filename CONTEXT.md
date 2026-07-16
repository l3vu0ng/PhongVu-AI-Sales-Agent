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
The structured set of preferences, budget, and requirements extracted from a customer's natural language input.
_Avoid_: User preferences, Chat state
   
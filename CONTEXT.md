# Domain Glossary

## Agent Pipeline

The sequence of isolated components that process an incoming chat message. The pipeline consists of:

1. **IntentRouter**: Analyzes the user's raw message and outputs a structured `Intent`.
2. **IntentHandler**: Executes necessary business logic and `Deep Tools` based on the `Intent`, gathering and returning an `ActionResult`.
3. **ResponseGenerator**: The deepest module that takes the `Intent` and `ActionResult`, formats the system prompt, invokes the LLM, and builds the final `AgentChatResponse` (with UI payloads like `AgentPayload[]`).

## Intent

The classified goal or action embedded in the user's message. It is modeled as a Discriminated Union (e.g., `{ type: 'greeting' } | { type: 'product_discovery' } | { type: 'comparison' } | { type: 'cart_action' } | { type: 'knowledge_search' }`). An `Intent` strictly contains the intention and constraints (e.g., `priceMax`, `query`, `productId`), but never contains fetched data, Evidence, or UI payloads.

## ActionResult

The raw data resulting from executing an `Intent`. It contains the outcomes of tools and database queries, such as `products`, `rankedProducts`, `evidence`, `pendingAction`, or `handoffReason`. It does not contain UI-specific payloads.

## Deep Tool

An `AgentTool` whose implementation logic, validation, and complex data fetching (like composing multiple adapter calls) are fully encapsulated in a dedicated module, rather than inline in a shallow registry. These are implemented as simple factory functions (e.g., `createSearchProductsTool()`), not classes.

## Seam

A boundary between modules (e.g., between `IntentRouter` and `IntentHandler`) that allows for independent testing and modification without touching the internals of adjacent modules.

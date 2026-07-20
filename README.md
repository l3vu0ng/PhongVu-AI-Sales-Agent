# PhongVu AI Sales Agent

PhongVu AI Sales Agent is a Next.js commerce assistant for product discovery,
recommendation, comparison, cart actions, image-based search, and optional web
research. The agent keeps business rules in the agent domain/application layers
and pushes vendor-specific details such as Supabase, OpenAI, LangGraph,
Langfuse, TinyFish, and ZenRows into infrastructure adapters and tools.

![System architecture](docs/assets/system-architecture.svg)

## What This Agent Does

- Answers customer questions through a chat UI backed by grounded commerce data.
- Searches, recommends, compares, and explains products using registered tools.
- Tracks short-term sales context such as preferences, missing qualification
  fields, pending confirmations, and recent recommendations.
- Supports product discovery from uploaded images.
- Uses governed tool execution with schema validation, role checks, approval
  checks, lifecycle hooks, and trace metadata.
- Can run an optional LangGraph LLM planner for tool planning.
- Can use TinyFish for bounded URL extraction when the customer asks the agent
  to inspect a link.

## Architecture

The current agent code is organized as a clean architecture slice inside
`src/server/agent`.

| Layer          | Location                                                | Responsibility                                                                                                                                 |
| -------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain         | `src/server/agent/domain`                               | Pure sales rules, capabilities, preferences, planning policy, intent contracts, and sales turn policy. No framework, database, or LLM imports. |
| Application    | `src/server/agent/application`                          | Use-case orchestration and ports. Interprets planner output, applies deterministic fallback, merges evidence, and updates session state.       |
| Pipeline       | `src/server/agent/pipeline`                             | Request routing, intent classification, response generation, and compatibility exports.                                                        |
| State          | `src/server/agent/state`                                | Session hydration and short-term context management.                                                                                           |
| Tools          | `src/server/agent/tools`                                | Product, cart, image, RAG, URL browsing, and external research tools behind a governed executor.                                               |
| Infrastructure | `src/infrastructues`, `src/server/ai`, `src/server/rag` | Supabase, OpenAI, Langfuse, RAG retrieval, and provider-specific integrations.                                                                 |
| API/UI         | `src/app`, `src/components`                             | Next.js routes and React chat experience.                                                                                                      |

The runtime flow is:

1. The chat API calls `agentRuntime.chat`.
2. Runtime loads or creates the Supabase conversation.
3. Session state hydrates short-term context from previous messages and stored
   agent context.
4. `directSalesTurn` classifies the sales intent and evaluates missing
   qualification fields.
5. The optional management orchestrator adds external evidence, for example
   TinyFish URL extraction.
6. The optional LangGraph planner proposes tool calls when `LLM_PLANNER_MODE`
   allows it.
7. `handleSalesTurn` executes the approved sales turn through the governed tool
   executor or deterministic fallback.
8. `generateResponse` creates the final assistant message from intent, tool
   output, evidence, and short-term context.
9. Runtime stores user and assistant messages back to Supabase.

## Agent Orchestration

### Deterministic Path

By default, `LLM_PLANNER_MODE=off`. The agent uses deterministic sales policies
and tool selection. This is the safest mode for local development, testing, and
baseline evaluation.

### LangGraph Planner

Set `LLM_PLANNER_MODE` to one of:

| Value     | Behavior                                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| `off`     | Disable LLM tool planning. Use deterministic handling only.                                                 |
| `shadow`  | Run LangGraph planning but do not let it control the final action. Useful for evaluation.                   |
| `enabled` | Let the LangGraph planner select authorized tool calls. Domain policy still validates allowed capabilities. |

The planner receives the current intent, raw user message, sales phase,
qualification status, and short-term `agentContext`.

### TinyFish URL Research

TinyFish is optional. When `TINYFISH_API_KEY` is set, the agent can inspect a URL
only when the user message contains both a URL and an action trigger such as
`analyze`, `browse`, `check`, `crawl`, `extract`, `inspect`, `read`, `scrape`,
or `visit`.

TinyFish results are converted into evidence and passed to response generation.
Use it for read-only link inspection, not order, payment, or account actions.

## Requirements

- Node.js 20 or newer
- pnpm 9 or newer
- A Supabase project with the expected commerce tables and storage setup
- An OpenAI API key

## Setup

Install dependencies:

```bash
pnpm install
```

Create local environment configuration:

```bash
cp .env.example .env
```

Fill in the required variables:

```bash
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
```

Common optional variables:

```bash
OPENAI_MODEL=
OPENAI_BASE_URL=
OPENAI_VISION_MODEL=
LLM_PLANNER_MODE=off
TINYFISH_API_KEY=
AGENT_DEBUG_TRACES=1
LANGFUSE_SECRET_KEY=
LANGFUSE_PUBLIC_KEY=
LANGFUSE_BASE_URL=
LANGFUSE_HOST=
CHAT_IMAGE_UPLOAD_MAX_BYTES=
```

Use `LLM_PLANNER_MODE=off` first. Move to `shadow` when comparing LangGraph
plans against deterministic behavior, then `enabled` after the eval suite is
acceptable.

## Run Locally

Start the development server:

```bash
pnpm dev
```

Open:

```text
http://localhost:3000
```

The main user path is the chat widget. Try messages such as:

```text
I need a laptop for gaming under 25 million VND.
Compare these two laptops for office work.
Do you have a lightweight laptop with 16GB RAM?
Analyze this product page: https://example.com/product
```

For the URL example, set `TINYFISH_API_KEY` first.

## API Usage

Non-streaming chat:

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "local-demo",
    "message": "Recommend a laptop for programming under 20 million VND"
  }'
```

Streaming chat:

```bash
curl -N -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "local-demo",
    "message": "Find a laptop for design work"
  }'
```

Enable debug traces locally by setting:

```bash
AGENT_DEBUG_TRACES=1
```

## Quality Checks

Run these before opening or merging a pull request:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm eval:agent
pnpm format:check
```

Useful targeted commands:

```bash
pnpm test src/tests/server/agent/domain
pnpm test src/tests/server/agent/application
pnpm test src/tests/server/agent/evals
pnpm test:e2e
```

## Development Notes

- Keep business decisions in `src/server/agent/domain`.
- Keep use-case coordination and ports in `src/server/agent/application`.
- Keep Supabase, OpenAI, LangGraph, TinyFish, Langfuse, and ZenRows details out
  of the domain layer.
- Add or change tools through the tool registry and governed executor.
- Treat cart mutation and checkout behavior as write actions that require
  explicit confirmation.
- Prefer deterministic behavior first, then use LangGraph in `shadow` mode to
  evaluate orchestration quality before enabling it.

## Maintainers

- Thai Tran Le
- Vuong Vo Le

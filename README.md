# Phong Vu AI Sales Agent

Text-first conversational sales assistant for the Phong Vu storefront. The current shipped app is a single Next.js codebase with OpenAI-driven responses, Supabase-backed commerce data, optional Langfuse tracing, image-based product discovery, and product-card recommendations.

## Current Scope

- Text-first chat with short recommendation replies
- Image upload for product discovery inside chat
- Product cards, cart actions, and checkout flow
- Tool-driven, grounded responses based on catalog data
- Deterministic agent evals in `evals/` and `src/tests/server/agent/evals`

## Current Architecture

| Layer         | Technology                      | Notes                                                    |
| ------------- | ------------------------------- | -------------------------------------------------------- |
| App           | Next.js App Router + TypeScript | UI, API routes, server logic, and tests live in one repo |
| LLM           | OpenAI                          | Primary runtime for customer-facing generation           |
| Commerce data | Supabase                        | Products, conversations, attachments, and order data     |
| Observability | Langfuse                        | Optional best-effort tracing                             |
| Testing       | Vitest                          | Component, API, runtime, and eval coverage               |

## Repo Layout

```text
src/
  app/           Next.js routes, pages, API handlers
  components/    Storefront UI and chat widget
  lib/           Shared client and server utilities
  server/        Agent runtime, tools, orchestration, observability
  tests/         Vitest suites and eval fixtures
supabase/
  migrations/    Repo-tracked schema changes
docs/
  audits/        Review artifacts for active vs dormant services
evals/
  agent-eval-report.html
```

## Environment

Copy `.env.example` to `.env.local` or `.env` and fill in the keys you actually use.

### Required

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `OPENAI_API_KEY`

### Optional

- `OPENAI_MODEL`
- `OPENAI_BASE_URL`
- `LANGFUSE_SECRET_KEY`
- `LANGFUSE_PUBLIC_KEY`
- `LANGFUSE_HOST`
- `AGENT_DEBUG_TRACES`
- `CHAT_IMAGE_UPLOAD_MAX_BYTES`

## Local Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality Gates

```bash
pnpm test
pnpm run typecheck
pnpm run lint
pnpm run format:check
pnpm run build
pnpm run eval:agent
```

## Notes

- Agora voice has been removed from the shipped runtime. The current product direction is text + image + product cards first.
- Historical PRDs, tasks, and design docs remain under `docs/` for reference. Treat this `README.md` and `.env.example` as the current setup source of truth.

## Authors

- Thai Tran Le
- Vuong Vo Le

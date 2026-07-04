﻿# Phong Vu AI Sales Agent - Design Specification

**Date**: 2026-07-03  
**Status**: In Progress  
**Scope**: Hackathon MVP that can grow into a real consumer product

---

## Liên kết nhanh
- [Project Overview (Tiếng Việt)](../../project-overview.md)
- [PRD (Tiếng Việt)](../../prds/2026-07-03-phongvu-ai-sales-agent-prd.md)
- [Task Breakdowns](../../tasks/)  
**PRD**: [Phong Vu AI Sales Agent PRD](../../prds/2026-07-03-phongvu-ai-sales-agent-prd.md) (Vietnamese)

---

## Problem Statement

Online shoppers on Phong Vu often need timely guidance while comparing products, checking stock, understanding promotions, and deciding whether a product fits their use case. The current opportunity is not only "add a chatbot", but to reduce uncertainty during product discovery and checkout.

Core problems:
- Shoppers drop off when they cannot quickly decide which product fits budget, specs, compatibility, or availability.
- Static search/filter UX does not capture natural intents such as "laptop for AutoCAD under 25 million" or "monitor good for PS5".
- Support teams spend time on repetitive questions about specs, warranty, promotions, delivery, and stock.
- Product data, price, promotions, and stock can become stale, so AI answers must be grounded in live or freshness-labeled sources.

## Product Direction

Build a **guided buying assistant**, not a generic support chatbot. The agent is the core runtime of the product: it owns intent understanding, planning, tool selection, grounding, recommendation, and high-impact action policy. Browse, product detail, compare, cart, and mobile chat flows should be agent-aware surfaces rather than separate CRUD screens with a chat widget attached.

Primary user jobs:
- Find products from natural language constraints: budget, use case, brand preference, specs, location, stock.
- Compare trade-offs in plain Vietnamese, including why one item is better for a specific user.
- Check live price, promotions, warranty, stock, and delivery-relevant availability.
- Convert recommendations into safe actions: compare, add to cart, open checkout, or hand off to human support.

Out of scope for MVP:
- Taking payment directly inside the agent.
- Account-level personalization that requires login.
- Fully autonomous order placement.
- Claims about medical, financial, or legally sensitive advice.

## Agent-Core Contract

This project must be implemented as an **agent-centered commerce runtime**, not as a normal e-commerce UI that calls CRUD APIs and displays a chatbot beside it.

Allowed consumer flow:

```text
User interaction
  -> Frontend agent hook/client
  -> Agent Runtime API
  -> Planner / Router
  -> Tool Registry
  -> Guarded Tool Executor
  -> Internal Tool Adapter
  -> Company data source / PostgreSQL / Qdrant / Redis / cart store
  -> Agent-composed response + structured UI payload
```

Forbidden bypasses for consumer-facing buying flows:
- Frontend must not call product search, recommendation, compare, price, stock, promotion, or cart mutation APIs directly when the action is part of an agent-assisted journey.
- Hooks such as `useProducts`, `useCart`, and `useSearch` must be thin wrappers over agent state or internal read-only display helpers; they must not become independent business logic paths.
- Backend public endpoints must not expose raw tool execution to the browser. Tools are internal capabilities selected and executed by the agent runtime.
- Scripts and ingestion jobs may write company data into catalog/index stores, but they must not bypass validation, normalization, freshness metadata, or embedding/versioning rules.

Permitted non-agent APIs:
- Health checks, static assets, internal admin/debug endpoints, and ingestion/admin operations.
- Read-only product display endpoints only when used to hydrate a page shell; recommendation, ranking, comparison reasoning, and cart-changing actions must flow through the agent runtime.

Implementation implication:
- The backend product/cart/search modules are **tool adapters**, not the core product experience.
- The frontend product UI renders structured payloads from the agent: product cards, comparison tables, clarification questions, action confirmations, and handoff states.
- Tests must include bypass checks that fail if consumer flows call product/cart/search adapters directly instead of going through the agent API.

## Backend Integration Modes

The brief asks for seamless integration with the existing e-commerce backend. Because the actual Phong Vu backend access is not confirmed, the project must support three explicit data/action modes:

| Mode | Data Source | Action Source | Use When | Notes |
|---|---|---|---|---|
| A. Official backend integration | Phong Vu API/feed/DB export | Real cart/checkout API or approved checkout deep link | Organizers provide credentials or documented integration | Highest fidelity; preferred production path |
| B. Structured dataset import | CSV/DB export provided by organizers/company | Simulated cart plus checkout deep link | Dataset exists but no write API is available | Best hackathon-safe path if official API is read-only |
| C. Simulated backend | Controlled mock/scraped demo dataset | Local cart store and simulated checkout handoff | No official data access is available | Must be labeled clearly in pitch/demo as simulated backend |

Rules:
- Phase 0 must select one mode before implementation starts.
- The agent-core contract stays the same in all modes; only tool adapters change.
- Scraping is a fallback for Mode C, not the assumed production source.
- The pitch must state which mode is used so judges understand whether live backend integration is real, imported, or simulated.

## Success Metrics

| Metric | Target | Measurement Requirement |
|---|---:|---|
| Conversion rate uplift | 15-20% within 6 months | A/B test against non-agent sessions |
| Product discovery drop-off reduction | 20% | Funnel tracking from search/listing/PDP to cart |
| Basic inquiry deflection | 40% | Tagged chat intents resolved without human handoff |
| Recommendation click-through | >= 12% | Product card clicks from chat recommendations |
| Add-to-cart assist rate | >= 5% of agent sessions | Cart additions after agent recommendation |
| Grounded answer rate | >= 90% | Offline eval set with source/tool evidence |
| P95 first token latency | <= 2.5s for text chat | Production telemetry |
| Hallucinated product/policy claims | < 2% in eval | Manual review + automated groundedness checks |

## Architecture Decisions

| Decision | Recommended Choice | Rationale |
|---|---|---|
| Frontend | Next.js App Router | Strong web UX, SSR/ISR where useful, mature React ecosystem |
| Backend | Python FastAPI | Async streaming, Python AI ecosystem, clean API boundary |
| Primary LLM | OpenAI GPT-4o-mini for most flows, GPT-4o only for complex comparison/advice | Controls cost while keeping high-quality reasoning where it matters |
| Embeddings | OpenAI `text-embedding-3-small` | Good enough for MVP, inexpensive, 1536 dimensions |
| Vector DB | Qdrant local/self-hosted for MVP; managed vector DB later only if ops load justifies it | Avoid premature paid dependency and keep data portable |
| Relational DB | PostgreSQL | Source of truth for normalized product/catalog/session data |
| Cache | Redis | Session state, response cache, rate limits, short-term memory |
| Voice | Phase 2: Agora RTC + ConvoAI | Valuable differentiator, but should not block the text-first buying flow |
| Workflow | n8n for ingestion orchestration, Python workers for deterministic normalization/indexing | n8n is good for orchestration, but core transformations should stay versioned/testable |
| Observability | Langfuse or OpenTelemetry-compatible logging | Required for prompt/tool tracing, cost, latency, and answer quality |
| Backend integration | Adapter-based modes A/B/C | Keeps agent runtime stable while swapping official API, dataset import, or simulated backend |
| Deployment | AWS ECS/Fargate + RDS + ElastiCache + S3/CloudFront | Sponsor credits fit this path; keep infra modest for MVP |

## System Architecture

```text
User Web/Mobile
  -> Next.js Product UI + Chat/Voice UI
  -> Frontend Agent Hooks/Client
  -> FastAPI Agent Runtime API
      -> Agent Orchestrator
          -> Intent Router / Planner
          -> Tool Registry
          -> Tool Executor with policy guardrails
          -> RAG Retriever
          -> Response Composer with citations/evidence
      -> Internal Tool Adapters
          -> Product/Search/Cart/Stock/Promotion adapters
  -> Data Layer
      -> PostgreSQL: products, prices, promotions, stock snapshots, sessions, carts
      -> Qdrant: product/policy embeddings with freshness metadata
      -> Redis: cache, rate limits, short-term conversation state
  -> Data Pipeline
      -> Approved source/scraper/import job
      -> Normalize + validate + dedupe
      -> Upsert PostgreSQL
      -> Re-index changed documents only
  -> Observability/Evaluation
      -> conversation traces, tool calls, cost, latency, feedback, offline eval results
```

The agent must never treat generated text as the source of truth. Price, stock, promotion, warranty, and cart state must come from internal tools backed by structured company data. The product is not "trained" by memorizing product facts in the LLM; it is grounded on company catalog, policy, price, stock, and promotion data through ingestion, structured tools, retrieval indexes, and freshness metadata.

## Component Design

### AI Agent Runtime

Core responsibilities:
- Own the consumer buying flow from user intent to structured UI payload.
- Classify intent and decide whether the request needs direct answer, RAG, structured product search, recommendation, cart action, or human handoff.
- Call internal tools for every dynamic claim: price, stock, promotion, warranty, cart.
- Explain recommendations with transparent trade-offs instead of only listing products.
- Ask a short follow-up question when critical constraints are missing, especially budget, use case, and preferred category.
- Refuse or qualify unsupported claims when data is missing or stale.

Routing:
- **Tier 1: FAQ and simple policy** with GPT-4o-mini, cached only when the answer was previously grounded by policy/product tools or RAG evidence.
- **Tier 2: product search, price, stock, promotions** with GPT-4o-mini plus tools/RAG.
- **Tier 3: complex comparison, compatibility, bundle advice** with GPT-4o plus tools/RAG.

Tier 1 grounded cache rules:
- Cached FAQ/policy answers must store `source_ids`, `tool_name`, `data_version`, `created_at`, `ttl`, and invalidation rules.
- Warranty, return policy, delivery, promotion, price, and stock answers are not allowed to be model-only cached text.
- Cache invalidates when policy documents, promotion windows, product data version, or price/stock snapshots change.
- If cache evidence is stale or missing, the agent must call the relevant tool/RAG path before answering.

Required internal tool registry:

| Internal Tool | Purpose | Guardrail |
|---|---|---|
| `search_products` | Natural language product search with filters | Must return structured product IDs and scores |
| `get_product_details` | Specs, warranty, images, category metadata | Include freshness timestamp |
| `compare_products` | Side-by-side comparison | Max 4 products for UX clarity |
| `check_stock` | Stock by online/store/location | Never infer stock from old product text |
| `check_price` | Current price and promotion summary | Must include last updated time |
| `get_promotions` | Active campaign lookup | Validate date range and eligibility |
| `recommend_products` | Ranked recommendations for a user job | Must include reason codes |
| `recommend_bundle` | Accessory/compatibility bundle suggestions | Must check compatibility constraints |
| `add_to_cart` | Add product after explicit user confirmation | Confirm quantity and product before action |
| `handoff_to_human` | Escalate unresolved or high-risk cases | Include chat summary and detected intent |
| `rag_knowledge_search` | Retrieve product/policy content | Internal only; response must cite evidence text/tool result |

### Company Data Grounding, RAG, and Search

The system is grounded on company product and policy data. It should not rely on general model knowledge for product facts. RAG supports product understanding, while structured search/tool calls remain the source for price, stock, promotion, cart, and filters.

Company-data training/grounding strategy:
- Ingest product catalog, specs, images metadata, policies, promotions, price snapshots, and stock snapshots from approved company sources or controlled demo imports.
- Normalize company data into typed schemas before indexing.
- Create embeddings and retrieval payloads from approved product/policy text, not from arbitrary web text.
- Keep product facts out of model fine-tuning unless the data is stable and reviewed; dynamic facts belong in tools and indexes.
- Optional later improvement: train/fine-tune small classifiers or rerankers for intent/category matching, but not for memorizing changing prices or stock.

Indexing strategy:
- Product overview: name, category, brand, short description, key specs.
- Technical specs: normalized and raw specs, with unit normalization.
- Policy/warranty: warranty terms, return policy, delivery caveats.
- Review/use-case summary: only if data source is reliable and labeled as summary.

Retrieval strategy:
- Extract filters from Vietnamese user queries: budget, brand, category, specs, location, use case.
- Use hybrid retrieval: text/vector search plus structured filters.
- Re-rank by relevance, stock, price fit, promotion, and business rules.
- Store `source_url`, `last_seen_at`, `data_version`, and `confidence` in payload.

### Lightweight Personalization and Recommendation

The MVP should satisfy the recommendation/personalization pillar without requiring login or collaborative filtering.

MVP approach:
- Session preference memory: budget, category, use case, preferred brands, rejected brands, location, and urgency.
- Rule/context reranker: combines semantic relevance, budget fit, stock availability, promotion fit, compatibility, and explicit user preferences.
- Reason codes: every recommendation should explain why it was selected and what trade-off it makes.
- Event signals: product card shown/clicked, compare opened, add-to-cart, negative feedback, and handoff reason.
- Optional later model: train/fine-tune a small intent classifier or reranker using anonymized events and eval labels; do not train product facts into the LLM.

### Data and Freshness

Consumer-real quality depends on data freshness more than model cleverness.

Required data contracts:
- Product catalog: SKU, canonical name, category taxonomy, brand, specs, images, URL.
- Pricing: original price, sale price, promotion linkage, last updated timestamp.
- Stock: channel/store/location availability, last updated timestamp, uncertainty state.
- Policies: warranty, return, delivery, installment, promotion terms.
- Events: chat intent, recommendation shown, product clicked, add-to-cart, checkout handoff.

Data model scope:
- Phase 1 may keep price, stock, and promotion references denormalized enough for speed if the demo dataset is small.
- Production model should split dynamic facts into `prices`, `stock_snapshots`, `promotion_products`, and `product_events` so price/stock/promo freshness can be versioned and audited independently from product catalog facts.
- Tools must read dynamic facts from these dedicated sources or their Phase 1 equivalents, never from LLM memory.

Data pipeline rules:
- Scraping/import must respect source terms and robots policies.
- Normalize specs into typed fields, not only JSON blobs.
- Run validation for missing prices, duplicate SKUs, invalid promotion dates, stale stock.
- Re-embed only changed product/policy documents.
- Show "last updated" or confidence language in the agent when freshness matters.

### Frontend Agent Experience

The UX should be a guided shopping surface, not just a floating chat bubble. Frontend state for discovery, compare, recommendation, and cart-assist must be mediated by agent hooks/client.

Required frontend agent interface:
- `agentClient`: the only browser client for agent-managed consumer actions.
- `useAgentSession`: session, consent, memory summary, and handoff state.
- `useAgentQuery`: chat/search/recommendation requests with streaming.
- `useAgentAction`: confirmable actions such as compare, add-to-cart, checkout handoff, and human handoff.
- `useAgentRecommendations`: structured recommendation cards and reason codes from the agent.
- `useAgentCart`: cart state as seen and modified through the agent action policy.

Core surfaces:
- Product listing with chat-aware filters and recommendation cards.
- Product detail page with context-aware questions: compare, warranty, stock, compatibility.
- Compare view that the agent can populate and explain.
- Cart view with compatible accessory suggestions and promotion reminders.
- Full-screen mobile chat optimized for one-handed use.

Interaction principles:
- Every recommendation should render as a product card with price, stock status, reason, and action.
- The agent should ask at most one clarifying question at a time.
- High-impact actions require explicit confirmation.
- When data is missing, the UI should show "need confirmation" instead of hiding uncertainty.

### Voice

Voice should be Phase 2 after the text chat path works well.

MVP voice requirements:
- Push-to-talk or clear listening state, not always-on recording.
- Editable transcript before important actions.
- Vietnamese STT/TTS with fallback to text when confidence is low.
- Consent notice before microphone use.

### Ops/Sales Handoff Surface

Ops and sales teams are explicit impacted users, so Phase 2 should include a minimal support surface rather than waiting for a full admin console.

MVP handoff inbox:
- List conversations requiring human support.
- Show detected intent, user need, products discussed, cart state, failed/missing tool evidence, and handoff reason.
- Provide a concise agent-generated summary with source/tool references.
- Let ops mark outcome: resolved, bad recommendation, wrong data, needs follow-up, or lost sale.
- Feed outcomes back into evaluation and reranking signals.

### Observability and Evaluation

Production readiness requires an evaluation loop:
- Log prompt version, model, tool calls, latency, token cost, retrieved sources, and final answer.
- Capture thumbs up/down, "not relevant", and "wrong price/stock" feedback.
- Maintain an offline Vietnamese eval set for product search, comparison, policy, price/stock, and cart flows.
- Track groundedness: every dynamic claim must map to a tool result or retrieved source.
- Add regression tests for agent tools and RAG retrieval before changing prompts.

## Risks and Mitigations

| Risk | Why It Matters | Mitigation |
|---|---|---|
| Stale price or stock | Directly damages trust and conversion | Tool-only dynamic claims, timestamps, freshness labels |
| Hallucinated product specs | Users may buy wrong products | RAG/tool evidence required, answer abstention when uncertain |
| Scraping fragility or compliance issue | Data source may break or be disallowed | Prefer official feed/API/import; use scraping only with policy review |
| Over-scoped hackathon build | Too many infra/product pieces can dilute demo quality | Text-first MVP, voice and full pipeline as Phase 2 |
| Cost spikes | GPT-4o and voice can exceed credits | Routing, cache, rate limits, budget alerts |
| Privacy risk | Conversations may contain personal data | Consent, retention limits, PII redaction in logs |
| Unsafe cart/checkout action | Bad UX if agent acts without confirmation | Explicit confirmation and undo path |

## MVP Build Order

### Phase 1: Text-First Buying Flow
1. Select backend integration mode A/B/C and document it in the demo/pitch.
2. Product schema, seed data, and company-data grounding contract.
3. Internal tool adapters for product search, detail, compare, price, stock, promotions, and cart.
4. Agent Runtime API with streaming and structured UI payloads.
5. Tool registry and guarded executor.
6. Frontend agent hooks/client; no direct consumer bypass to product/cart/search adapters.
7. Basic RAG and grounded Tier 1 cache for product/policy support.
8. Product cards, compare UI, and cart action driven by agent payloads.
9. Lightweight session personalization/reranker, observability logs, bypass tests, and offline eval seed set.

### Phase 2: Real-World Readiness
1. Data ingestion workflow with validation and incremental re-indexing.
2. Minimal ops/sales handoff inbox and support summary.
3. Feedback capture and quality dashboard.
4. Voice chat with transcript confirmation.
5. A/B tracking for conversion and drop-off.

### Phase 3: Consumer Product Expansion
1. Personalization based on session behavior and explicit preferences.
2. Compatibility-aware bundles for PC components, monitors, accessories.
3. Store/location-aware availability and pickup guidance.
4. Promotion optimization and campaign-aware recommendations.
5. Full admin console for product data quality, prompt versions, eval results, handoff analytics, and failed conversations.

## Open Product Questions

1. Which backend integration mode is available for the demo: official API/feed, CSV/DB export, or simulated backend?
2. What categories should MVP optimize first: laptops, monitors, PC components, or accessories?
3. Should the agent prioritize conversion, margin, promotion clearance, or user-fit when rankings conflict?
4. What level of checkout integration is allowed: add-to-cart only, checkout deep link, or order creation?
5. What data retention policy should apply to anonymous chat sessions?
6. Which non-agent read-only product endpoints are acceptable for page hydration, and which flows must be strictly agent-managed?
7. What fields are available for session-based personalization and which user events may be logged for reranking/evaluation?
8. What minimum handoff workflow would ops/sales teams expect in the demo?



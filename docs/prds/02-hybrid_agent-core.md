# Hybrid Sponsor AI Sales Agent PRD

**Date**: 2026-07-04  
**Status**: Draft for implementation planning  
**Product**: Phong Vu AI Sales Agent  
**Direction**: Full-solution AI sales agent for e-commerce website/app, not a small chatbot MVP

---

## 1. Problem Statement

Phong Vu online shoppers do not receive timely, real-time assistance during product discovery, comparison, price/promotion checks, stock checks, and cart decisions. This creates friction during the highest-intent moments of the buying journey and contributes to low conversion, product discovery drop-off, and repetitive workload for sales/operations teams.

The business problem is not only "add chat". The desired product is an AI sales agent that becomes a guided buying layer across the website/app, grounded in live or freshness-labeled commerce data, capable of recommending products, answering policy/spec questions, assisting cart actions, and handing off unresolved cases to human teams.

## 2. Evidence And Business Outcomes

### Evidence

- User-provided problem statement: low website/app conversion due to lack of real-time interaction and timely assistance.
- User-provided impacted teams: online shoppers, operations, and sales teams.
- User-provided data readiness: structured product data can be prepared in Supabase/PostgreSQL with products, promotions, conversations, events, carts, and orders.
- Market direction: e-commerce assistants are moving from static chat widgets toward guided product discovery, recommendation, conversational support, and agentic commerce workflows.

### Expected Outcomes

| Outcome                               |                         Target | How Measured                                                     |
| ------------------------------------- | -----------------------------: | ---------------------------------------------------------------- |
| Conversion rate uplift                |   15-20% within first 6 months | A/B test agent-assisted sessions vs non-agent sessions           |
| Product discovery drop-off reduction  |                            20% | Funnel tracking from search/listing/product detail to cart       |
| Support deflection                    | 40% of basic product inquiries | Tagged conversation outcomes: specs, warranty, promotions, stock |
| Add-to-cart assist rate               |        >= 5% of agent sessions | `add_to_cart` events after agent recommendation                  |
| Recommendation engagement             |                     >= 12% CTR | Product card clicks from agent responses                         |
| Grounded answer rate                  |                         >= 90% | Offline evaluation with tool/source evidence                     |
| Hallucinated price/stock/promo claims |                           < 2% | Manual review plus automated evidence checks                     |

## 3. Product Vision

Build a real AI sales agent for Phong Vu's e-commerce website/app that helps shoppers decide what to buy, explains trade-offs in Vietnamese, grounds every dynamic claim in commerce data, and safely assists actions such as compare, add-to-cart, and checkout handoff.

The agent should eventually operate across product listing pages, product detail pages, comparison flows, cart, support surfaces, and voice/chat interfaces. The first implementation slice should be demo-capable and technically honest, but the architecture must support a full production path.

## 4. Primary Users

### Online Shopper

- **Who**: A shopper browsing Phong Vu online, often comparing multiple products across laptops, PCs, components, monitors, peripherals, and accessories.
- **Current behavior**: Searches manually, opens many tabs, reads specs, asks support, or abandons when price/stock/promotion details are unclear.
- **Trigger**: Needs help choosing a product for a use case, budget, brand preference, compatibility, stock, or promotion.
- **Success state**: Receives a short, grounded recommendation with product cards, clear trade-offs, current price/stock/promotion status, and a safe next action.

### Operations And Sales Teams

- **Who**: Staff handling repeated product, stock, warranty, promotion, and sales inquiries.
- **Current behavior**: Answer repetitive questions manually and resolve cases without unified conversation context.
- **Trigger**: The agent cannot answer confidently, detects stale/missing data, or the user requests human help.
- **Success state**: Receives a concise handoff summary with products discussed, user intent, cart state, failed/missing evidence, and next-best action.

## 5. Job To Be Done

When I am shopping online and unsure which product fits my budget, use case, compatibility needs, stock location, or promotion eligibility, I want a real-time AI sales agent to guide me using reliable commerce data, so I can decide faster and proceed to cart or checkout with confidence.

## 6. Proposed Solution

Build a hybrid sponsor-heavy AI sales agent platform:

- **Stable agent core**: Agent Runtime API, tool registry, guarded executor, structured UI payloads, session memory, and cart action policy.
- **Sponsor showcase paths**: Integrate sponsor SDKs/services where they strengthen the demo and future production story.
- **Supabase data source**: Use user-prepared Supabase/PostgreSQL mock data as the first commerce source.
- **Simulated cart**: Support add-to-cart and order/cart events in Supabase without real payment/order placement.
- **Adapter-first architecture**: Keep all sponsor and backend dependencies behind provider/tool adapters so real Phong Vu backend integration can replace mock sources later.

The key product stance: the agent is not a side widget. It is the runtime that coordinates search, recommendation, product facts, policy answers, cart actions, personalization, and handoff.

## 7. Key Hypothesis

We believe a grounded AI sales agent with real-time conversational assistance, product recommendation, search/retrieval, and safe cart actions will reduce buyer uncertainty for Phong Vu online shoppers.

We will know we are right when agent-assisted sessions show higher conversion, lower product discovery drop-off, meaningful add-to-cart assists, and measurable support deflection for basic product and policy inquiries.

## 8. What We Are Not Building Yet

- **Direct payment inside the agent**: Payment is high-risk and requires real checkout/backend integration.
- **Fully autonomous order placement**: Cart and checkout actions require explicit user confirmation.
- **Model-only product memory**: Price, stock, promotion, warranty, and product specs must come from tools/data, not unsourced model text.
- **One-category-only assistant**: The system must be category-agnostic because the user wants all products prioritized.
- **Public raw tool execution API**: The browser must not call internal product/search/cart tools directly.
- **Full admin console in the first implementation slice**: Start with minimal ops/sales handoff and observability, then expand.

## 9. Scope

### Must Have

| Capability                            | Rationale                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------- |
| Agent Runtime API                     | Central entry point for all agent-assisted buying flows                    |
| Tool registry and guarded executor    | Ensures dynamic claims and actions go through controlled tools             |
| Supabase product/search/cart adapters | Uses prepared mock data while preserving production adapter boundary       |
| Product recommendation and comparison | Core shopper value and required AI technology pillar                       |
| Search and knowledge retrieval        | Required for product discovery and grounded answers                        |
| Simulated add-to-cart                 | Demonstrates commerce action safely without real order placement           |
| Langfuse or equivalent tracing        | Required to debug, evaluate, and pitch reliability                         |
| Structured frontend payloads          | Product cards, comparison tables, confirmations, and handoff states        |
| Sponsor utilization map               | Makes hackathon/sponsor story explicit without corrupting the architecture |

### Should Have

| Capability                                | Rationale                                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| ClickHouse event analytics                | Strong event tracking and recommendation analytics path                            |
| BytePlus recommendation adapter           | Sponsor-backed personalization/recommendation showcase if integration is feasible  |
| n8n ingestion workflow                    | Useful sponsor-backed data pipeline orchestration                                  |
| Bright Data / ZenRows / Apify import path | Sponsor-backed data acquisition path for demo data expansion                       |
| Ops/sales handoff inbox                   | Shows business workflow beyond shopper chat                                        |
| Model gateway fallback                    | Allows OpenAI primary with Kimi/Virtuals/Antitech/Featherless fallback experiments |

### Could Have

| Capability                                  | Rationale                                             |
| ------------------------------------------- | ----------------------------------------------------- |
| Agora voice agent                           | High-impact demo but should not block text-first flow |
| Tencent RTC backup                          | Alternative RTC path if useful for sponsor coverage   |
| Notion handoff workspace                    | Fast ops/sales workflow integration                   |
| Terminal3 / TinyFish orchestration showcase | Useful if SDKs are accessible and stable              |
| AWS deployment                              | Production-like deployment using sponsor credits      |

## 10. Sponsor Utilization Strategy

This PRD uses a hybrid approach: sponsor services are maximized in the solution story, but each sponsor dependency sits behind an interface or adapter unless it is foundational.

| Sponsor           | Role                                                             | Core Or Showcase         | Implementation Position                               |
| ----------------- | ---------------------------------------------------------------- | ------------------------ | ----------------------------------------------------- |
| OpenAI            | Primary reasoning, tool calling, embeddings, response generation | Core                     | Model gateway primary provider                        |
| AWS / Kiro        | Deployment, infra, developer workflow                            | Core for production path | Deploy/runtime environment after local/Supabase slice |
| Supabase          | Prepared product/cart/event data source                          | Core for first slice     | PostgreSQL source adapter                             |
| Langfuse          | Tracing, evaluation, prompt/tool observability                   | Core                     | Agent runtime tracing wrapper                         |
| ClickHouse        | Event analytics, funnel tracking, recommendation signals         | Core-later               | Event sink adapter after Supabase events              |
| BytePlus          | Recommendation/search enhancement                                | Showcase/core-later      | Recommendation provider adapter                       |
| Bright Data       | Data acquisition                                                 | Showcase                 | Ingestion source adapter                              |
| ZenRows           | Data acquisition                                                 | Showcase                 | Ingestion source adapter                              |
| Apify             | Scraping/automation/data import                                  | Showcase                 | Ingestion source adapter                              |
| n8n               | Ingestion and handoff orchestration                              | Showcase                 | Workflow orchestrator for imports and handoffs        |
| Agora             | Voice and real-time conversational layer                         | Showcase                 | Voice channel adapter                                 |
| Tencent Cloud RTC | RTC backup/alternative                                           | Showcase                 | Optional voice channel adapter                        |
| Terminal3         | Agent orchestration/network credits                              | Showcase                 | Orchestration provider adapter if SDK available       |
| TinyFish          | Agent platform/credits                                           | Showcase                 | Orchestration provider adapter if SDK available       |
| Kimi / Moonshot   | Model fallback                                                   | Showcase                 | Model gateway fallback provider                       |
| Virtuals          | Inference credits                                                | Showcase                 | Model gateway fallback provider                       |
| Antitech          | API credits / backup inference                                   | Showcase                 | Model or tool provider fallback                       |
| Featherless       | Premium model access                                             | Showcase                 | Model gateway fallback experiment                     |
| Notion            | Ops/sales handoff workspace                                      | Showcase                 | Handoff destination adapter                           |
| Daytona           | Cloud development environment                                    | Support                  | Dev environment if needed                             |
| TRAE              | Dev workflow                                                     | Support                  | Coding/demo workflow if useful                        |

## 11. Data Requirements

The first implementation uses Supabase/PostgreSQL mock data prepared by the user. The schema includes:

- `products`: SKU, name, brand, category, subcategory, price, specs, image URLs, rating, warranty, stock status, source URL, version, confidence, timestamps.
- `promotions`: discount metadata, product/category targeting, active date range.
- `conversations`: session-level message history, summary, resolution type, inquiry category.
- `events`: behavioral events including product view, comparison, cart, checkout, purchase, chat start/end.
- `cart_items`: simulated cart state by session.
- `orders` and `order_items`: simulated order records for demo and analytics.

### Data Assumptions

- Supabase is the first source of truth for demo product, promotion, conversation, event, and cart state.
- Mock data should cover all product categories, not only laptops.
- Price, stock, promotion, and warranty claims must include freshness or source metadata where available.
- Cart is simulated. No real payment or real order submission is performed in the first slice.
- If official Phong Vu backend credentials become available, only adapters should change; the agent contract should remain stable.

## 12. Agent-Core Contract

All consumer buying flows must go through the agent runtime.

```text
User Web/App
-> Frontend Agent Client/Hooks
-> Agent Runtime API
-> Planner / Router
-> Tool Registry
-> Guarded Tool Executor
-> Internal Tool Adapter
-> Supabase / Sponsor Provider / Future Phong Vu Backend
-> Agent response + structured UI payload
```

Forbidden bypasses:

- Frontend must not directly call product search, recommendation, comparison, price, stock, promotion, or cart mutation APIs for agent-assisted buying flows.
- Backend must not expose raw tool execution to the browser.
- Product facts must not be invented by the model.
- Cart mutation must not happen without explicit user confirmation.

## 13. Core User Flow

1. Shopper opens the Phong Vu website/app assistant.
2. Shopper asks a natural-language request, for example: "Tư vấn laptop học AI, chơi game nhẹ, dưới 25 triệu."
3. Agent extracts constraints: category, budget, use case, preferred specs, brand, urgency.
4. Agent calls internal tools for product search, price, stock, promotion, and recommendation.
5. Agent returns:
   - short Vietnamese answer,
   - product cards,
   - reason codes,
   - trade-offs,
   - confidence/freshness notes,
   - suggested actions.
6. Shopper compares products or asks follow-up questions.
7. Agent asks for explicit confirmation before simulated add-to-cart.
8. Cart state is stored in Supabase and event tracking is recorded.
9. If data is missing or confidence is low, agent creates a handoff summary for sales/ops.

## 14. Technical Approach

**Feasibility**: Medium-high.

The repository already contains a Next.js frontend scaffold and documentation defining an agent-centered architecture. The implementation still needs backend/runtime scaffolding, data adapters, and testing boundaries.

### Recommended System Boundaries

| Module                | Responsibility                                                                 |
| --------------------- | ------------------------------------------------------------------------------ |
| Frontend Agent Client | Streaming requests, structured payload rendering, confirmation UX              |
| Agent Runtime API     | Session handling, routing, orchestration, policy enforcement                   |
| Model Gateway         | OpenAI primary, optional fallback providers                                    |
| Tool Registry         | Defines typed internal tools and schemas                                       |
| Guarded Tool Executor | Enforces evidence, freshness, action confirmation, and logging                 |
| Supabase Adapters     | Product, promotion, event, conversation, and cart access                       |
| Recommendation Layer  | Rule/context reranking first; BytePlus adapter later                           |
| Retrieval Layer       | Product/policy search and evidence payloads                                    |
| Observability Layer   | Langfuse traces, tool logs, costs, latency, eval outcomes                      |
| Sponsor Adapters      | BytePlus, Terminal3, TinyFish, Bright Data, ZenRows, Apify, n8n, Agora, Notion |

### Internal Tools

| Tool                   | Purpose                                            | Source                               |
| ---------------------- | -------------------------------------------------- | ------------------------------------ |
| `search_products`      | Product discovery with filters and semantic intent | Supabase first, search adapter later |
| `get_product_details`  | Specs, warranty, images, metadata                  | Supabase                             |
| `compare_products`     | Side-by-side comparison                            | Supabase + agent composer            |
| `check_price`          | Current price and promotion summary                | Supabase                             |
| `check_stock`          | Stock status and freshness                         | Supabase                             |
| `get_promotions`       | Active promotion lookup                            | Supabase                             |
| `recommend_products`   | Ranked recommendations with reason codes           | Rule reranker first, BytePlus later  |
| `add_to_cart`          | Simulated cart mutation after confirmation         | Supabase `cart_items`                |
| `record_event`         | Analytics and behavior tracking                    | Supabase first, ClickHouse later     |
| `handoff_to_human`     | Escalate unresolved cases                          | Local table first, Notion/n8n later  |
| `rag_knowledge_search` | Product/policy evidence search                     | Supabase/vector index later          |

## 15. Implementation Phases

| #   | Phase                              | Description                                                                 | Status  | Parallel | Depends | PRP Plan |
| --- | ---------------------------------- | --------------------------------------------------------------------------- | ------- | -------- | ------- | -------- |
| 0   | Product/Data Foundation            | Finalize data contract, Supabase schema, seed strategy, agent boundaries    | pending | -        | -       | -        |
| 1   | Agent Runtime Core                 | Build API, session handling, model gateway, tool registry, guarded executor | pending | -        | 0       | -        |
| 2   | Supabase Commerce Tools            | Implement product/search/detail/price/stock/promo/cart/event adapters       | pending | with 3   | 1       | -        |
| 3   | Frontend Agent Experience          | Build chat/search UI, product cards, compare payloads, confirmation UX      | pending | with 2   | 1       | -        |
| 4   | Recommendation And Personalization | Add rule reranker, session memory, reason codes, event-driven ranking       | pending | -        | 2, 3    | -        |
| 5   | Observability And Evaluation       | Add Langfuse traces, eval seed set, groundedness checks, bypass tests       | pending | with 4   | 1       | -        |
| 6   | Sponsor Showcase Integrations      | Add BytePlus/ClickHouse/n8n/ingestion/model fallback adapters as feasible   | pending | -        | 2, 5    | -        |
| 7   | Voice And Handoff                  | Add Agora voice path and ops/sales handoff workflow                         | pending | -        | 3, 5    | -        |
| 8   | AWS Deployment And Demo Readiness  | Deploy production-like demo, cost guardrails, pitch instrumentation         | pending | -        | 5, 6    | -        |

### Phase Details

#### Phase 0: Product/Data Foundation

- **Goal**: Make the full-solution scope implementable without ambiguity.
- **Scope**: Supabase schema, category-agnostic data strategy, all product categories, mock data quality rules, agent-core contract.
- **Success signal**: Agent tools can rely on typed data for products, promotions, conversations, events, carts, and simulated orders.

#### Phase 1: Agent Runtime Core

- **Goal**: Establish the agent as the central commerce runtime.
- **Scope**: Runtime API, model gateway, session state, router/planner, tool registry, guarded executor, action confirmation rules.
- **Success signal**: A user query can route to tools and return structured response payloads without frontend bypass.

#### Phase 2: Supabase Commerce Tools

- **Goal**: Ground all product and cart behavior in Supabase.
- **Scope**: Search, detail, comparison, price, stock, promotions, add-to-cart, event recording.
- **Success signal**: Agent can answer and act using Supabase data with source/freshness metadata.

#### Phase 3: Frontend Agent Experience

- **Goal**: Make the buying flow visible and usable.
- **Scope**: Chat interface, product cards, compare table, confirmation modal, cart state, uncertainty and freshness UI.
- **Success signal**: Shopper can discover, compare, and add products to a simulated cart through the agent.

#### Phase 4: Recommendation And Personalization

- **Goal**: Satisfy recommendation/personalization as a real product capability.
- **Scope**: Session preference memory, rule/context reranker, reason codes, event signals.
- **Success signal**: Agent recommendations change based on user budget, use case, rejected brands, and observed behavior.

#### Phase 5: Observability And Evaluation

- **Goal**: Prove the system is reliable, grounded, and improvable.
- **Scope**: Langfuse traces, latency/cost tracking, prompt/tool logs, groundedness evals, bypass tests.
- **Success signal**: Each answer can be inspected with model, prompt, tool calls, sources, latency, and result quality.

#### Phase 6: Sponsor Showcase Integrations

- **Goal**: Maximize sponsor value without making the architecture brittle.
- **Scope**: BytePlus recommendation adapter, ClickHouse event sink, n8n ingestion flow, Bright Data/ZenRows/Apify source adapters, model fallback providers, Terminal3/TinyFish orchestration experiments.
- **Success signal**: Demo can show sponsor-backed capabilities while still functioning if a sponsor adapter is unavailable.

#### Phase 7: Voice And Handoff

- **Goal**: Expand from text assistance to real sales workflow.
- **Scope**: Agora voice channel, transcript confirmation, human handoff summary, Notion/n8n handoff destination.
- **Success signal**: User can speak to the agent and unresolved cases can reach sales/ops with useful context.

#### Phase 8: AWS Deployment And Demo Readiness

- **Goal**: Turn the solution into a credible deployed demo and production path.
- **Scope**: AWS deployment, environment configuration, cost limits, monitoring, demo script, fallback handling.
- **Success signal**: Public or judge-accessible demo runs with traceable user journeys and clear sponsor utilization.

## 16. Acceptance Criteria

### Product Acceptance

- Shopper can ask product discovery questions in Vietnamese.
- Agent returns product recommendations across all available categories, not only one category.
- Agent explains trade-offs with reason codes.
- Agent can compare products.
- Agent can answer basic product/spec/warranty/promotion questions from data.
- Agent can simulate add-to-cart only after explicit confirmation.
- Agent can hand off unresolved or low-confidence cases.

### Technical Acceptance

- Frontend agent-assisted flows go through Agent Runtime API.
- Product/search/cart/promo tools are internal adapters.
- Dynamic claims are tool-grounded.
- Supabase is the first source for product, promotion, cart, conversation, and event state.
- Langfuse or equivalent trace captures prompts, tools, model provider, latency, and outputs.
- Tests or checks prevent direct consumer bypass of internal tools.

### Sponsor Acceptance

- PRD and implementation plan identify sponsor role by layer.
- At least one sponsor-backed capability is visible in the initial demo beyond OpenAI.
- Sponsor integrations are adapterized with fallback behavior.
- Pitch can explain what is core now, what is showcase now, and what becomes production later.

## 17. Risks And Mitigations

| Risk                                             | Likelihood | Impact | Mitigation                                                                        |
| ------------------------------------------------ | ---------- | -----: | --------------------------------------------------------------------------------- |
| Scope expands into too many sponsor integrations | High       |   High | Core first, sponsor adapters phased, each integration has fallback                |
| Mock data feels too shallow for all categories   | Medium     |   High | Seed representative products across categories, add data confidence and freshness |
| Price/stock hallucination                        | Medium     |   High | Tool-only dynamic claims, answer abstention, trace evidence                       |
| Cart action feels unsafe                         | Low        |   High | Explicit confirmation, simulated cart, no real checkout in first slice            |
| Sponsor SDK availability is unclear              | Medium     | Medium | Keep SDKs behind interfaces and mark unsupported providers as TBD                 |
| Voice distracts from buying flow                 | Medium     | Medium | Text-first core; voice after recommendation/cart flow is stable                   |
| Frontend bypasses agent contract                 | Medium     |   High | Tests/checks and strict client boundary                                           |
| Supabase schema drifts from production backend   | Medium     | Medium | Adapter boundary and typed data contracts                                         |

## 18. Open Questions

- [ ] Which exact Supabase project and environment variables will be used?
- [ ] How many products per category are required for a convincing all-products demo?
- [ ] Will product images use real source URLs, generated placeholders, or locally stored assets?
- [ ] Are promotion and stock timestamps realistic enough to support freshness language?
- [ ] Which sponsor SDKs/API keys are already accessible today?
- [ ] Should ClickHouse be introduced immediately or after Supabase event tracking works?
- [ ] Should Notion be required for handoff or kept as a sponsor showcase?
- [ ] What is the final demo script for judges/stakeholders?

## 19. Decisions Log

| Decision            | Choice                       | Alternatives                                    | Rationale                                            |
| ------------------- | ---------------------------- | ----------------------------------------------- | ---------------------------------------------------- |
| Product direction   | Full-solution AI sales agent | Small chatbot MVP                               | User explicitly wants real business solution         |
| Sponsor strategy    | Hybrid sponsor-heavy         | Pure core only, sponsor-heavy hard dependencies | Maximizes sponsor story while preserving reliability |
| Initial data source | Supabase mock data           | Official backend, CSV only, scraper first       | User provided Supabase/PostgreSQL schema direction   |
| Product scope       | All products/categories      | Laptop-only MVP                                 | User requested prioritizing all products             |
| Cart integration    | Simulated add-to-cart        | Real checkout, no cart                          | Demonstrates commerce action safely                  |
| PRD orientation     | Implementation-first         | Pitch-only                                      | User requested implementation-focused PRD            |

## 20. Research Summary

### Market Context

Conversational commerce is moving toward guided product discovery, personalized recommendations, real-time support, and agent-assisted checkout. The common pattern is not just a chatbot box; the strongest systems connect conversation to product data, recommendation, search, support workflow, and commerce actions.

Reference signals:

- [Disney Store AI shopping assistant pilot](https://www.techradar.com/streaming/entertainment/exclusive-disney-store-is-testing-an-ai-shopping-assistant-that-could-change-how-you-shop) shows retailer interest in natural-language product discovery and tailored recommendations.
- [Learning to Ask: Conversational Product Search](https://arxiv.org/abs/2411.14466) supports the need for multi-turn clarification and preference learning in shopping search.
- [Wizard of Shopping](https://arxiv.org/abs/2502.00969) highlights target-oriented e-commerce dialogue generation grounded in product search trajectories.
- [Shopping Reasoning Bench](https://arxiv.org/abs/2606.12608) reinforces that real shopping assistants need multi-turn reasoning, trade-off analysis, and compatibility assessment beyond simple Q&A.
- [Walmart and Google Gemini AI shopping coverage](https://www.axios.com/2026/01/11/walmart-google-gemini-ai-shopping) signals the broader move toward agent-assisted product discovery, cart building, and commerce actions.

### Technical Context From Repository

The repository already includes:

- Next.js frontend scaffold.
- Existing agent-centered design specification.
- Existing sponsor SDK integration notes.
- Existing workflow docs for RAG and full chat flow.
- User-provided Supabase/PostgreSQL schema for product, promotion, conversation, event, cart, and order data.

The main implementation gap is runtime code: backend agent runtime, typed tool adapters, frontend agent client/hooks, Supabase integration, evaluation, and sponsor adapters.

---

_Generated: 2026-07-04_  
_Status: Draft - ready for review before implementation planning_

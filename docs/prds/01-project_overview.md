# Phong Vũ AI Sales Agent — Project Prompt

## Context (carry forward)

Đây là dự án Hackathon cho đề bài "AI Sales Agent for E-Commerce" của Phong Vũ.
Mục tiêu: xây dựng sản phẩm thực tế có thể có người dùng thật — KHÔNG phải demo hackathon đơn giản.

### Quyết định nền tảng (ưu tiên, không khóa mù)

- **Product framing**: Agent-core guided buying assistant cho consumer thật, không phải generic support chatbot hay e-commerce CRUD UI gắn thêm chat widget.
- **Stack**: Next.js (Frontend) + Python FastAPI (Backend) + PostgreSQL + Redis.
- **LLM**: OpenAI-first — GPT-4o cho complex reasoning, GPT-4o-mini cho routing/FAQ/tool flows, `text-embedding-3-small` cho RAG.
- **Source of truth**: Company product/policy/price/stock data trong PostgreSQL + Qdrant + internal tool adapters. LLM không được tự suy diễn dữ liệu động.
- **Vector DB**: Qdrant local/self-hosted cho MVP; Pinecone/managed vector DB chỉ dùng nếu ops load hoặc demo constraints yêu cầu.
- **Voice AI**: Agora RTC + ConvoAI là Phase 2 sau khi text-first buying flow ổn định.
- **Backend Integration Mode**: Phase 0 phải chọn rõ Mode A/B/C: official API/feed, structured CSV/DB export, hoặc simulated backend. Agent runtime giữ nguyên; chỉ thay tool adapters.
- **Data Pipeline**: n8n Cloud Pro để orchestrate; normalization/indexing quan trọng nên viết bằng Python worker có test.
- **Observability/Eval**: Langfuse hoặc OpenTelemetry-compatible logs cho prompt, tool calls, latency, cost, feedback, groundedness.
- **Deploy**: AWS ($1,000 credits) — ECS Fargate + RDS + ElastiCache + S3/CloudFront, nhưng giữ footprint MVP nhỏ.
- **Design**: Mobile-first, responsive, premium UI — bắt buộc dùng taste-skills.

### Sponsor credits khả dụng

| Nhà tài trợ        | Credits / Perk              | Dùng cho                                     | Ưu tiên   |
| ------------------ | --------------------------- | -------------------------------------------- | --------- |
| Kiro / AWS         | $100 credits                | AI dev IDE                                   | 🔵 Medium |
| AWS                | $1,000 credits              | Infra: ECS, RDS, ElastiCache, S3, CloudFront | 🟢 High   |
| OpenAI             | $150 + 2 tháng ChatGPT Plus | GPT-4o, GPT-4o-mini, Embeddings API          | 🟢 High   |
| Bright Data        | $100 credits                | Web scraping Phong Vũ                        | 🟢 High   |
| ClickHouse         | $500 credits                | ClickHouse Cloud (analytics/observability)   | 🟢 High   |
| Terminal 3         | 20,000 test credits         | Network, blockchain (optional)               | 🔵 Medium |
| Kimi / Moonshot AI | $10 credits                 | Backup LLM                                   | 🟡 Low    |
| ZenRows            | Developer Plan (~$69.99)    | Web scraping backup                          | 🔵 Medium |
| Agora              | 10,000 min + 300 credits    | RTC + ConvoAI (Voice AI)                     | 🟢 High   |
| TRAE               | Pro ($50)                   | Dev tool                                     | 🟢 High   |
| Notion             | Business with AI ($6,000+)  | Project management, docs                     | 🟢 High   |
| BytePlus           | V-START ($15,000)           | Recommendation/Search (khám phá thêm)        | 🟢 High   |
| Apify              | $25 credits                 | Web scraping backup                          | 🔵 Medium |
| TinyFish           | 1,650 agent credits         | Agent platform (optional)                    | 🟡 Low    |
| n8n                | Cloud Pro (1 tháng)         | Workflow orchestration                       | 🟢 High   |
| Daytona            | $100 credits                | Cloud dev environment                        | 🟢 High   |
| Featherless        | Premium access ($25/mo)     | (optional)                                   | 🟡 Low    |
| Tencent Cloud      | $100 RTC voucher            | Backup voice (optional)                      | 🟡 Low    |
| Virtuals           | $10,000 inference credits   | Inference backup (optional)                  | 🟢 High   |
| Antitech           | $12,000 API credits         | AI API (khám phá thêm)                       | 🟢 High   |
| Langfuse           | Free tier (~$14.99)         | LLM observability                            | 🟢 High   |

---

## Nguyên tắc Consumer-Real

- Agent là **core runtime của guided commerce**: hiểu intent, lập kế hoạch, chọn tool, gọi tool, ground câu trả lời, trả structured UI payload. Không được biến agent thành chatbot phụ bên cạnh CRUD UI.
- Mọi claim về **giá, tồn kho, khuyến mãi, bảo hành, cart** phải đến từ internal tools/structured company data và nên có `last_updated` khi dữ liệu có thể stale.
- Recommendation phải giải thích bằng reason codes: phù hợp budget, use case, stock, promotion, compatibility, hoặc trade-off.
- Cart/checkout là high-impact action: phải có xác nhận rõ ràng trước `add_to_cart`; MVP không tự tạo order/payment.
- Luôn có human handoff khi thiếu dữ liệu, người dùng bực/frustrated, hoặc câu hỏi vượt ngoài phạm vi agent.
- Log phải được thiết kế từ đầu: intent, retrieved sources, tool calls, model, token cost, latency, feedback, conversion events.
- Data ingestion phải tôn trọng nguồn dữ liệu và điều khoản sử dụng; scraping chỉ là fallback khi không có API/feed chính thức.
- Dự án không "train" LLM để nhớ facts sản phẩm động. Sản phẩm được grounded bằng dữ liệu công ty qua ingestion, schema, embeddings, RAG, tool adapters, eval set; fine-tune chỉ cân nhắc cho intent/reranker ổn định sau này.
- Recommendation/personalization MVP phải có session preference memory + lightweight reranker + reason codes, không cần login.
- Ops/Sales phải có handoff inbox tối giản trong Phase 5, không đợi full admin console Phase 3/production.

---

## Agent-Core Contract

Consumer-facing buying flows PHẢI đi qua agent runtime:

```text
User interaction
  → frontend agent hook/client
  → `/api/agent/*` runtime endpoint
  → router/planner
  → tool registry
  → guarded tool executor
  → internal tool adapter
  → company data source / DB / Qdrant / Redis / cart store
  → agent-composed response + structured UI payload
```

### Allowed

- `frontend/src/agent/client/agentClient.ts` là browser client chính cho agent-managed flows.
- `useAgentSession`, `useAgentQuery`, `useAgentAction`, `useAgentRecommendations`, `useAgentCart` là hooks chính cho consumer UI.
- Backend product/search/cart/stock/promotion modules là **tool adapters** nằm sau agent runtime.
- Product pages có thể hydrate dữ liệu read-only cơ bản, nhưng recommendation, ranking, comparison reasoning, stock/price claim, và cart mutation phải đi qua agent.
- Scripts ingestion được phép ghi data sau normalize/validate/version/freshness metadata.

### Forbidden

- KHÔNG để frontend gọi trực tiếp product search/cart/price/stock/promotion APIs cho flow tư vấn mua hàng.
- KHÔNG expose raw tool execution endpoint cho browser.
- KHÔNG để `useProducts`, `useCart`, `useSearch` chứa business logic độc lập bypass agent. Nếu tồn tại, chúng chỉ là read-only display helpers hoặc wrapper trên agent state.
- KHÔNG để LLM trả facts sản phẩm từ trí nhớ model; mọi facts động phải grounded bằng tool/RAG trên dữ liệu công ty.
- KHÔNG train/fine-tune LLM để nhớ giá, tồn kho, khuyến mãi. Dynamic facts thuộc về tool/index, không thuộc model weights.

### Agent response payload

Agent endpoint nên trả cả text stream và structured payload:

```ts
type AgentPayload =
  | { type: "message"; markdown: string; evidence?: Evidence[] }
  | { type: "product_cards"; products: ProductCard[]; reasons: ReasonCode[] }
  | { type: "comparison"; products: ProductComparison[] }
  | { type: "clarification"; question: string; options?: string[] }
  | {
      type: "action_confirmation";
      action: AgentAction;
      risk: "low" | "medium" | "high";
    }
  | { type: "handoff"; reason: string; summary: string };
```

---

## Backend Integration Modes

Phase 0 phải chọn một mode trước khi build:

| Mode                            | Data Source                          | Action Source                                             | Ghi chú                                      |
| ------------------------------- | ------------------------------------ | --------------------------------------------------------- | -------------------------------------------- |
| A. Official backend integration | Phong Vũ API/feed/DB export          | Real cart/checkout API hoặc checkout deep link được duyệt | Preferred production path                    |
| B. Structured dataset import    | CSV/DB export từ BTC/công ty         | Simulated cart + checkout deep link                       | Hackathon-safe nếu không có write API        |
| C. Simulated backend            | Controlled mock/scraped demo dataset | Local cart store + simulated checkout handoff             | Phải nói rõ trong pitch là simulated backend |

Luật:

- Agent-core contract không đổi giữa các mode.
- Chỉ `backend/app/catalog/adapters.py` và `backend/app/tools/*` đổi theo mode.
- Scraping là fallback cho Mode C, không phải production default.
- Pitch/demo phải nói rõ mode đang dùng để tránh giám khảo hiểu nhầm về live backend integration.

---

## Deliverable

Xây dựng một **conversational AI sales agent** hoàn chỉnh cho Phong Vũ e-commerce, bao gồm:

1. **AI Chat Agent** — Trò chuyện thông minh, tư vấn sản phẩm, so sánh, hỗ trợ checkout
2. **Product Discovery UI** — Browse, search, filter sản phẩm
3. **Voice Chat** — Nói chuyện bằng giọng nói với agent (Agora)
4. **Data Pipeline** — Import/scrape, process, validate, embed product data
5. **Deployment** — Production-ready trên AWS
6. **Evaluation & Observability** — Trace prompt/tool, đo groundedness, latency, cost, feedback, conversion attribution
7. **Guardrails & Handoff** — Xác nhận trước hành động cart/checkout, fallback human support khi thiếu dữ liệu
8. **Agent-Core Runtime** — Frontend dùng agent hooks/client; backend dùng tool registry/executor/adapters; không bypass qua CRUD API cho consumer buying flows
9. **Ops/Sales Handoff Inbox** — Queue tối giản cho conversation cần người xử lý, có summary/evidence/outcome labels

---

## Kiến trúc Hệ thống

```
┌─────────────────────────────────────────────────────┐
│                 FRONTEND — Next.js                   │
│  Agent Hooks/Client: useAgentSession, useAgentQuery, │
│  useAgentAction, useAgentRecommendations,            │
│  useAgentCart                                        │
│  Chat UI + Product UI + Compare + Cart + Voice UI    │
│  Mobile-first, Responsive, Premium Design           │
└──────────────────────┬──────────────────────────────┘
                       │ REST + WebSocket + SSE
┌──────────────────────┴──────────────────────────────┐
│              BACKEND — Python FastAPI                │
│  ┌────────────────────────────────────────────────┐ │
│  │ Agent Runtime API                              │ │
│  │ Router/Planner → Tool Registry → Guarded       │ │
│  │ Tool Executor → Response Composer              │ │
│  └──────────────────────┬─────────────────────────┘ │
│                         │ internal only             │
│  ┌──────────────────────┴─────────────────────────┐ │
│  │ Tool Adapters: product/search/cart/stock/      │ │
│  │ promotion/policy + RAG + session memory        │ │
│  └────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────┐
│                    DATA LAYER                        │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │ PostgreSQL   │  │ Qdrant       │  │ Redis      │ │
│  │ (RDS)        │  │ (Vector DB)  │  │(ElastiCache│ │
│  │              │  │              │  │)           │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                  DATA PIPELINE                       │
│  Approved source/API/scraper → n8n orchestration →  │
│  Python normalize/validate → PostgreSQL + Qdrant    │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│             OBSERVABILITY + EVALUATION              │
│  Prompt/tool traces, cost, latency, feedback,       │
│  groundedness evals, funnel/conversion events       │
└─────────────────────────────────────────────────────┘
```

---

## Chi tiết Từng Component

### 1. Agent Runtime (Backend Core)

**File**: `backend/app/agent/`

Agent Runtime là core của sản phẩm. Frontend không gọi tool trực tiếp; frontend gửi intent/action vào agent runtime, runtime chọn tool và trả text stream + structured UI payload.

AI Agent sử dụng OpenAI Function Calling với smart routing:

```
User Input → Intent Router (GPT-4o-mini) → Route:
  ├── TIER 1 (Simple): GPT-4o-mini direct only for greeting/chitchat
  │   → FAQ/policy cached only if grounded by tool/RAG evidence
  │   → ~60% queries, ~$0.0003/query
  │
  ├── TIER 2 (Medium): GPT-4o-mini + RAG + Tools
  │   → Product search, stock check, price check
  │   → ~25% queries, ~$0.003/query
  │
  └── TIER 3 (Complex): GPT-4o + RAG + Tools
      → Product comparison, configuration advice, recommendations
      → ~15% queries, ~$0.02/query
```

**Tier 1 Grounded Cache Rules**:

- FAQ/policy cache phải lưu `source_ids`, `tool_name`, `data_version`, `created_at`, `ttl`, invalidation rule.
- Warranty, return policy, delivery, promotion, price, stock không được là model-only cached text.
- Cache invalidates khi policy docs, promotion windows, product data version, price/stock snapshots thay đổi.
- Nếu evidence thiếu/stale, agent phải gọi tool/RAG trước khi trả lời.

**Internal Agent Tools (Function Calling, không public trực tiếp)**:

| Tool                   | Input                                         | Output                              | Trigger                                 |
| ---------------------- | --------------------------------------------- | ----------------------------------- | --------------------------------------- |
| `search_products`      | query, filters (category, price_range, brand) | Product list + relevance scores     | "Tìm laptop gaming dưới 20 triệu"       |
| `get_product_details`  | product_id                                    | Full specs, reviews, stock          | "Cho xem chi tiết con này"              |
| `compare_products`     | product_ids[] (max 4)                         | Side-by-side comparison table       | "So sánh 2 con laptop này"              |
| `check_stock`          | product_id, location (optional)               | Availability by store               | "Còn hàng không?"                       |
| `check_price`          | product_id                                    | Current price + active promotions   | "Giá bao nhiêu?"                        |
| `get_promotions`       | category (optional)                           | Active deals list                   | "Có khuyến mãi gì?"                     |
| `recommend_products`   | user_need, filters, context                   | Ranked product cards + reason codes | "Laptop cho sinh viên IT dưới 20 triệu" |
| `recommend_bundle`     | product_id, use_case                          | Compatible accessories / bundles    | "Mua laptop này cần thêm gì?"           |
| `add_to_cart`          | product_id, quantity                          | Cart confirmation + cart summary    | Chỉ sau khi user xác nhận rõ            |
| `get_warranty_policy`  | product_id or category                        | Warranty terms & conditions         | "Bảo hành bao lâu?"                     |
| `handoff_to_human`     | reason, summary                               | Support handoff payload             | Thiếu dữ liệu, user bực, case phức tạp  |
| `rag_knowledge_search` | query                                         | Relevant product docs/specs         | Internal retrieval (not user-facing)    |

**System Prompt Persona**: "Trợ lý bán hàng Phong Vũ" — thân thiện, am hiểu công nghệ, proactive suggest, nói tiếng Việt tự nhiên. Biết khi nào cần upsell và khi nào cần tôn trọng budget.

**Conversation Memory**:

- Short-term: Redis — last 20 messages per session
- Long-term: PostgreSQL — user preferences, interaction history
- Context management: Sliding window + summary compression

### 2. Company Data Grounding + RAG Pipeline

**File**: `backend/app/rag/`, `backend/app/catalog/`, `backend/app/tools/`

Dự án được grounded trên dữ liệu sản phẩm/chính sách của công ty qua ingestion, schema, retrieval index và tool adapters. Không coi fine-tune LLM là nguồn sự thật cho catalog động.

**Chunking Strategy** (per product):

- Chunk 1: Product Overview — name + description + key specs + price
- Chunk 2: Full Technical Specs — detailed specifications
- Chunk 3: Reviews & Use-case Summary — user reviews + recommended use cases
- Chunk 4: Warranty & Policy — warranty terms, return policy

**Embedding**: OpenAI `text-embedding-3-small` (1536 dims)

**Search**: Hybrid search

- Vector similarity (semantic meaning)
- Payload filter (price range, brand, category, stock status)
- Re-rank + score fusion → Top-K results (K=5-10)

**Query Enhancement**:

- Expand Vietnamese abbreviations
- Extract structured filters from natural language
- Add category synonyms

### 3. Lightweight Personalization / Recommendation

**File**: `backend/app/recommendation/`

MVP recommendation phải rõ là Recommendation System / Personalization, dù chưa dùng login:

- Session preference memory: budget, category, use case, preferred/rejected brands, location, urgency.
- Lightweight reranker: semantic relevance + budget fit + stock + promotion + compatibility + explicit preferences.
- Reason codes bắt buộc cho mỗi product card.
- Event signals: product shown/clicked, compare opened, add-to-cart, negative feedback, handoff reason.
- Không fine-tune LLM để nhớ facts sản phẩm. Nếu train sau này thì chỉ cho intent classifier/reranker ổn định.

### 4. Frontend (Next.js)

**File**: `frontend/`

**QUAN TRỌNG**: Dùng taste-skills (design-taste-frontend, high-end-visual-design) để đạt chất lượng premium. KHÔNG làm UI generic.

**Pages**:

```
/                     → Homepage + featured products + chat widget (floating)
/products             → Product grid with filters + chat panel (side)
/products/[id]        → Product detail + chat context-aware
/compare              → Side-by-side comparison (max 4 products)
/cart                 → Shopping cart + AI suggestions
/chat                 → Full-screen chat mode (mobile-first)
/ops/handoff          → Minimal ops/sales handoff inbox
```

**Chat UI Components**:

- Text message bubbles (markdown rendered, code blocks, tables)
- Product Card (inline trong chat — image, name, price, "Add to Cart" button)
- Comparison Table (side-by-side specs)
- Quick Reply Chips (suggestion buttons: "So sánh thêm", "Xem giỏ hàng")
- Promotion Banner (highlighted deal)
- Voice Transcript (with waveform icon, editable)
- Streaming response (SSE — real-time typing effect)

**Chat Input Bar**:

- Text input field
- Voice toggle button (🎤) — switch text/voice mode
- Attachment button (📎) — upload ảnh sản phẩm để hỏi
- Quick suggestion chips phía trên input

**Responsive Strategy**:

- Desktop: Split layout — product grid (left) + chat panel (right, resizable)
- Tablet: Chat drawer từ phải
- Mobile: Bottom sheet chat → expandable to full screen
- Breakpoints: 375px / 768px / 1024px / 1440px

**Design System Tokens**:

| Token          | Value                                   | Usage                            |
| -------------- | --------------------------------------- | -------------------------------- |
| Primary        | `#1a73e8` (Phong Vũ blue)               | CTA, links, active states        |
| Secondary      | `#ff6d00` (Orange)                      | Sale badges, promotions, urgency |
| Background     | `#f8f9fa`                               | Page background                  |
| Surface        | `#ffffff`                               | Cards, chat bubbles, panels      |
| AI Bubble      | `#e8f0fe` (Light blue tint)             | AI message background            |
| User Bubble    | `#1a73e8`                               | User message background          |
| Text Primary   | `#1f1f1f`                               | Body text                        |
| Text Secondary | `#5f6368`                               | Captions, metadata               |
| Success        | `#34a853`                               | In stock, success states         |
| Error          | `#ea4335`                               | Out of stock, errors             |
| Font Stack     | `'Be Vietnam Pro', 'Inter', sans-serif` | Vietnamese-optimized typography  |

### 5. Ops/Sales Handoff Inbox

**File**: `backend/app/handoff/`, `frontend/src/app/ops/handoff/`

MVP cần surface tối giản cho ops/sales:

- Queue các conversation cần người xử lý.
- Hiển thị detected intent, user need, sản phẩm đã bàn, cart state, missing/failed tool evidence, handoff reason.
- Agent-generated support summary phải có source/tool references.
- Ops outcome labels: resolved, bad recommendation, wrong data, needs follow-up, lost sale.
- Outcome được feed lại eval/reranker.

### 6. Observability & Evaluation

**File**: `backend/app/observability/`, `backend/app/evals/`

**Required telemetry**:

- Prompt version, model, token cost, latency, routing tier
- Tool calls, tool inputs/outputs, retrieved source IDs
- User feedback: helpful, not relevant, wrong price/stock, needs human
- Funnel events: product card shown/clicked, compare opened, add-to-cart, checkout handoff

**Eval sets**:

- Vietnamese product search queries with expected product/category matches
- Policy/warranty Q&A with expected source snippets
- Price/stock/promotions cases that require tool use
- Comparison/recommendation cases with expected reason quality
- Regression tests for hallucinated product specs and stale data claims

### 7. Voice AI (Agora RTC + ConvoAI)

**File**: `frontend/components/VoiceChat/`

**Flow**:

```
User speaks → Agora RTC (audio capture) → ConvoAI STT (tiếng Việt)
→ Text sent to FastAPI AI Agent → Response text
→ ConvoAI TTS (Vietnamese voice) → Agora RTC (audio playback)
```

**UX**:

- Toggle button trong chat input bar
- Waveform animation khi đang nghe
- Pulsing dot khi AI đang xử lý
- Transcript hiện trong chat bubble (text + audio indicator)
- Fallback: nếu STT không chính xác, hiện editable transcript

### 8. Data Pipeline (n8n + Scraping/Import)

**Workflows (n8n Cloud Pro orchestration + Python workers)**:

| Workflow       | Schedule       | Action                                                                                      |
| -------------- | -------------- | ------------------------------------------------------------------------------------------- |
| Product Sync   | Daily          | Approved source/API/scrape → clean → normalize → PostgreSQL + incremental re-embed → Qdrant |
| Price Monitor  | Every 6 hours  | Check price changes → update DB → flag promotions                                           |
| Promotion Sync | Manual/Webhook | Parse active promotions → update promotions table                                           |
| Data Quality   | Weekly         | Validate data integrity, flag missing fields                                                |

**Scraping Targets** (Bright Data $100 / Apify $25):

- phongvu.vn product pages
- Categories: Laptop, PC Components, Monitors, Peripherals, Networking, Accessories
- Data points: name, brand, category, price (original/sale), specs (JSONB), images, stock, ratings, warranty
- Target volume: ~5,000-10,000 products
- Required metadata: `source_url`, `last_seen_at`, `data_version`, `confidence`, `terms_checked`

### 9. Database Schema (PostgreSQL)

```sql
-- Products
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(500) NOT NULL,
    brand VARCHAR(100),
    category VARCHAR(100) NOT NULL,
    subcategory VARCHAR(100),
    price_original DECIMAL(15,2) NOT NULL,
    price_sale DECIMAL(15,2),
    installment_available BOOLEAN DEFAULT FALSE,
    specs JSONB DEFAULT '{}',
    description TEXT,
    image_urls TEXT[] DEFAULT '{}',
    rating DECIMAL(2,1),
    review_count INTEGER DEFAULT 0,
    warranty_months INTEGER,
    warranty_details TEXT,
    stock_status VARCHAR(20) DEFAULT 'in_stock',
    source_url VARCHAR(500),
    data_version VARCHAR(50),
    last_seen_at TIMESTAMP,
    confidence DECIMAL(3,2),
    url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Promotions
CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(300) NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL,
    discount_value DECIMAL(15,2),
    product_ids UUID[],
    category VARCHAR(100),
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Conversations
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    user_id VARCHAR(100),
    messages JSONB[] DEFAULT '{}',
    summary TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Events for measurement and eval
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    product_id UUID,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Production dynamic fact tables (Phase 2/production target; Phase 1 may denormalize if demo dataset is small)
-- prices(product_id, original_price, sale_price, currency, source, observed_at, data_version)
-- stock_snapshots(product_id, channel, location, status, quantity, observed_at, data_version)
-- promotion_products(promotion_id, product_id, eligibility_rules, created_at)
-- product_events(session_id, product_id, event_type, metadata, created_at)

-- Cart
CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    product_id UUID REFERENCES products(id),
    quantity INTEGER DEFAULT 1,
    added_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_brand ON products(brand);
CREATE INDEX idx_products_price ON products(price_sale);
CREATE INDEX idx_products_specs ON products USING GIN(specs);
CREATE INDEX idx_cart_session ON cart_items(session_id);
CREATE INDEX idx_conversations_session ON conversations(session_id);
CREATE INDEX idx_events_session_type ON events(session_id, event_type);
```

---

## Cấu trúc Thư mục

```
AABW_RetailTrack/
├── frontend/                          # Next.js App
│   ├── src/
│   │   ├── app/                       # App Router pages
│   │   │   ├── page.tsx               # Homepage
│   │   │   ├── layout.tsx             # Root layout
│   │   │   ├── products/
│   │   │   │   ├── page.tsx           # Product listing
│   │   │   │   └── [id]/page.tsx      # Product detail
│   │   │   ├── compare/page.tsx       # Comparison page
│   │   │   ├── cart/page.tsx          # Cart page
│   │   │   ├── chat/page.tsx          # Full-screen chat
│   │   │   └── ops/handoff/page.tsx   # Minimal ops/sales handoff inbox
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   │   ├── ChatPanel.tsx      # Main chat container
│   │   │   │   ├── ChatMessage.tsx    # Message bubble (text/product/compare)
│   │   │   │   ├── ChatInput.tsx      # Input bar + voice toggle
│   │   │   │   ├── ProductCard.tsx    # Inline product card in chat
│   │   │   │   ├── CompareTable.tsx   # Inline comparison table
│   │   │   │   ├── QuickReplies.tsx   # Suggestion chips
│   │   │   │   └── VoiceChat.tsx      # Agora voice integration
│   │   │   ├── products/
│   │   │   │   ├── ProductGrid.tsx    # Product listing grid
│   │   │   │   ├── ProductFilter.tsx  # Filter sidebar
│   │   │   │   ├── ProductCardFull.tsx# Full product card
│   │   │   │   └── ProductDetail.tsx  # Detail view
│   │   │   ├── cart/
│   │   │   │   ├── CartDrawer.tsx     # Cart slide-over
│   │   │   │   └── CartItem.tsx       # Cart item row
│   │   │   └── ui/                    # Shared UI primitives
│   │   │       ├── Button.tsx
│   │   │       ├── Input.tsx
│   │   │       ├── Badge.tsx
│   │   │       ├── Skeleton.tsx
│   │   │       └── Modal.tsx
│   │   ├── agent/
│   │   │   ├── client/
│   │   │   │   └── agentClient.ts    # Only browser client for agent-managed flows
│   │   │   ├── hooks/
│   │   │   │   ├── useAgentSession.ts
│   │   │   │   ├── useAgentQuery.ts
│   │   │   │   ├── useAgentAction.ts
│   │   │   │   ├── useAgentRecommendations.ts
│   │   │   │   └── useAgentCart.ts
│   │   │   └── types.ts              # Structured agent payloads
│   │   ├── hooks/
│   │   │   ├── useChat.ts            # Thin wrapper over agent query stream
│   │   │   ├── useVoice.ts           # Agora voice hooks
│   │   │   ├── useCart.ts            # Thin wrapper over useAgentCart
│   │   │   └── useProducts.ts        # Read-only hydration/helper only
│   │   ├── lib/
│   │   │   ├── api.ts                # Non-agent admin/health/static fetch only
│   │   │   ├── agora.ts             # Agora SDK config
│   │   │   └── utils.ts             # Helpers
│   │   └── styles/
│   │       ├── globals.css           # Design system tokens + base styles
│   │       └── chat.module.css       # Chat-specific styles
│   ├── public/
│   │   └── assets/                   # Static assets, icons
│   ├── next.config.js
│   ├── package.json
│   └── tsconfig.json
│
├── backend/                           # Python FastAPI
│   ├── app/
│   │   ├── main.py                   # FastAPI app entry
│   │   ├── config.py                 # Settings (env vars)
│   │   ├── agent/
│   │   │   ├── __init__.py
│   │   │   ├── runtime.py            # Agent runtime entrypoint
│   │   │   ├── planner.py            # Intent planning + routing
│   │   │   ├── tool_registry.py      # Available internal tools
│   │   │   ├── tool_executor.py      # Guarded tool execution
│   │   │   ├── policies.py           # Confirmation, safety, handoff policies
│   │   │   ├── grounding.py          # Evidence/citation enforcement
│   │   │   ├── prompts.py            # System prompts + templates
│   │   │   └── memory.py             # Conversation memory manager
│   │   ├── tools/
│   │   │   ├── __init__.py
│   │   │   ├── product_tools.py      # Internal agent tools
│   │   │   ├── cart_tools.py
│   │   │   ├── stock_tools.py
│   │   │   ├── promotion_tools.py
│   │   │   └── policy_tools.py
│   │   ├── catalog/
│   │   │   ├── __init__.py
│   │   │   ├── repository.py         # Company catalog data access
│   │   │   ├── adapters.py           # Company/import/source adapters
│   │   │   └── normalizer.py         # Typed specs + freshness metadata
│   │   ├── recommendation/
│   │   │   ├── __init__.py
│   │   │   ├── preferences.py        # Session preference memory
│   │   │   ├── reranker.py           # Lightweight contextual reranker
│   │   │   └── reason_codes.py       # Explainable recommendation reasons
│   │   ├── handoff/
│   │   │   ├── __init__.py
│   │   │   ├── inbox.py              # Ops/sales handoff queue
│   │   │   └── summary.py            # Support summary with evidence
│   │   ├── rag/
│   │   │   ├── __init__.py
│   │   │   ├── embedder.py           # OpenAI embedding wrapper
│   │   │   ├── indexer.py            # Chunk + index products
│   │   │   ├── retriever.py          # Hybrid search (vector + filter)
│   │   │   └── enhancer.py           # Query enhancement
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── agent.py              # Agent runtime endpoints (SSE + payloads)
│   │   │   ├── admin_products.py     # Internal/admin/debug only
│   │   │   └── voice.py              # Voice token/session endpoints
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── product.py            # Product SQLAlchemy model
│   │   │   ├── conversation.py       # Conversation model
│   │   │   ├── cart.py               # Cart model
│   │   │   └── promotion.py          # Promotion model
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── chat.py               # Pydantic schemas for chat
│   │   │   ├── product.py            # Product schemas
│   │   │   └── cart.py               # Cart schemas
│   │   └── db/
│   │       ├── __init__.py
│   │       ├── database.py           # SQLAlchemy engine + session
│   │       ├── redis.py              # Redis connection
│   │       └── qdrant.py             # Qdrant client
│   ├── scripts/
│   │   ├── seed_data.py              # Seed mock data
│   │   ├── build_index.py            # Build vector index
│   │   └── scrape_products.py        # Scraping script
│   ├── tests/
│   │   ├── test_agent.py
│   │   ├── test_rag.py
│   │   └── test_api.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── data/                              # Mock data
│   ├── products.json                 # Scraped product data
│   ├── promotions.json               # Promotion data
│   └── policies.json                 # Warranty & policy docs
│
├── infra/                             # AWS Infrastructure
│   ├── docker-compose.yml            # Local dev (PostgreSQL, Redis, Qdrant)
│   ├── Dockerfile.frontend
│   ├── Dockerfile.backend
│   └── aws/
│       ├── ecs-task-definition.json
│       └── cloudformation.yml
│
├── n8n/                               # n8n workflow exports
│   ├── product-sync.json
│   ├── price-monitor.json
│   └── promotion-sync.json
│
├── docs/
│   └── superpowers/
│       └── specs/                    # Design specs
│
├── GEMINI.md                         # This file
├── README.md
├── .gitignore
└── .env.example
```

---

## Thứ tự Build (Execution Order)

PHẢI build theo thứ tự sau, hoàn thành từng phase trước khi chuyển sang phase tiếp:

### Phase 0: Product/Data Contract

1. Chọn Backend Integration Mode A/B/C và ghi rõ trong pitch/demo
2. Chọn category MVP chính (khuyến nghị: laptop + màn hình hoặc laptop-only để demo sâu)
3. Định nghĩa product taxonomy, typed specs, freshness metadata
4. Định nghĩa event taxonomy cho funnel/conversion/eval/reranking
5. Tạo offline eval seed set bằng tiếng Việt

### Phase 1: Foundation (Backend Core)

1. Setup FastAPI project structure
2. Database models + migrations (SQLAlchemy + Alembic)
3. Docker Compose (PostgreSQL, Redis, Qdrant)
4. Seed mock product data (JSON → PostgreSQL)
5. Internal catalog repository + admin/debug product endpoints only
6. Basic health check + CORS setup

### Phase 2: AI Agent

1. OpenAI integration (GPT-4o + GPT-4o-mini)
2. Agent Runtime API (`/api/agent/*`) with SSE + structured payloads
3. Intent Router/Planner
4. Tool Registry + Guarded Tool Executor
5. Internal tool adapters (search, compare, stock, price, cart, promotion, policy)
6. Grounded Tier 1 cache for FAQ/policy answers
7. System prompt + grounding policy
8. Conversation memory (Redis + PostgreSQL)

### Phase 3: RAG Pipeline

1. Product chunking strategy
2. OpenAI embedding generation
3. Qdrant indexing
4. Hybrid search (vector + payload filter)
5. Query enhancement
6. Integration with Agent Runtime

### Phase 4: Frontend — PHẢI DÙNG TASTE-SKILLS

1. Next.js project setup (App Router)
2. Design system (globals.css — tokens, typography, spacing)
3. Agent client + hooks (`useAgentSession`, `useAgentQuery`, `useAgentAction`, `useAgentRecommendations`, `useAgentCart`)
4. Chat UI components (ChatPanel, ChatMessage, ChatInput, streaming)
5. Product browsing rendered from agent-aware state (ProductGrid, filters, ProductDetail)
6. Cart functionality through `useAgentCart` / `useAgentAction`
7. Comparison page driven by agent payload
8. Responsive layout (mobile-first)
9. Premium polish — animations, transitions, micro-interactions

### Phase 5: Observability, Eval, Guardrails & Ops Handoff

1. Prompt/tool tracing
2. Feedback capture
3. Offline eval runner
4. Guardrails cho stale data, unsupported claims, cart confirmation
5. Human handoff payload
6. Minimal ops/sales handoff inbox
7. Lightweight reranker outcome feedback

### Phase 6: Voice AI

1. Agora RTC SDK integration
2. ConvoAI STT/TTS setup
3. Voice toggle in ChatInput
4. Visual feedback (waveform, pulsing indicators)
5. Transcript display in chat

### Phase 7: Data Pipeline

1. Bright Data/Apify scraping scripts
2. n8n workflow: product sync
3. n8n workflow: price monitor
4. Automated re-embedding on data update

### Phase 8: Deploy & Polish

1. Dockerize frontend + backend
2. AWS ECS deployment
3. RDS + ElastiCache setup
4. S3 + CloudFront for frontend
5. Environment variables + secrets management
6. End-to-end testing
7. Performance optimization

---

## Ràng buộc (Constraints)

- KHÔNG thêm features ngoài scope đã liệt kê. Nếu phát sinh ý tưởng mới → ghi vào backlog, KHÔNG implement.
- KHÔNG để LLM tự suy diễn giá, tồn kho, khuyến mãi, bảo hành hoặc trạng thái cart.
- KHÔNG để frontend bypass agent bằng cách gọi trực tiếp product/search/cart/price/stock/promotion APIs trong consumer buying flows.
- KHÔNG expose raw tool execution endpoint cho browser; tools chỉ được gọi bởi agent runtime.
- KHÔNG implement `useProducts`, `useCart`, `useSearch` như business logic độc lập. Chúng phải là wrapper/read-only helper dưới agent contract.
- KHÔNG tự tạo order/payment trong MVP; checkout chỉ là hướng dẫn/deep link hoặc add-to-cart có xác nhận.
- KHÔNG log PII thô nếu không cần; redact số điện thoại/email/địa chỉ trong observability logs.
- KHÔNG scrape nếu chưa kiểm tra điều khoản/robots hoặc chưa có phương án fallback mock/import.
- KHÔNG bắt đầu build khi chưa chọn Backend Integration Mode A/B/C.
- KHÔNG cache FAQ/policy nếu không có evidence/source/version/TTL.
- KHÔNG coi personalization là LLM tự nói hay; phải có session preferences + reranker + reason codes.
- KHÔNG dùng authentication/login cho demo — session-based bằng cookie/localStorage.
- KHÔNG dùng TailwindCSS trừ khi được chỉ định. Dùng vanilla CSS + CSS Modules.
- MỌI commit phải có message mô tả rõ ràng.
- KHÔNG skip testing — viết test cho agent tools và API endpoints.
- KHÔNG hardcode API keys — dùng environment variables.
- Khi gặp lỗi → dùng systematic-debugging skill trước khi patch random.
- Khi implement UI → PHẢI dùng design-taste-frontend và high-end-visual-design skills.
- Trước khi claim "done" → PHẢI chạy verification (build, test, visual check).

---

## Verification Plan

### Automated

- `pytest` cho backend (agent runtime, tool registry/executor, RAG, API)
- `npm run build` cho frontend (no errors)
- `npm run lint` (clean output)

### Manual

- Chat flow: hỏi sản phẩm → nhận recommendation → so sánh → add to cart
- Voice: nói tiếng Việt → agent hiểu → trả lời bằng voice
- Responsive: kiểm tra 375px, 768px, 1024px, 1440px qua browser agent
- Streaming: response phải stream real-time, không delay toàn bộ
- Groundedness: dynamic claims phải có tool result/source evidence
- Grounded cache: Tier 1 FAQ/policy cache có source/version/TTL và invalidation
- Bypass check: consumer flows không gọi trực tiếp product/search/cart adapters
- Recommendation check: product cards có reason codes và reranker inputs
- Ops check: handoff inbox hiển thị summary + reason + outcome labels
- Eval: chạy bộ câu hỏi tiếng Việt cho search, compare, policy, price/stock, cart
- Telemetry: có log model, prompt version, token cost, latency, tool calls, feedback

---

## Done When

- [ ] AI Chat Agent trả lời câu hỏi sản phẩm chính xác, stream response
- [ ] Backend Integration Mode A/B/C được chọn và ghi rõ trong demo/pitch
- [ ] RAG search trả về sản phẩm phù hợp từ semantic query
- [ ] Function calling hoạt động qua internal tool registry/executor (search, compare, stock, price, cart)
- [ ] Voice chat hoạt động (nói tiếng Việt → nhận response voice)
- [ ] Product browsing với filter/sort hoạt động qua agent-aware state
- [ ] Cart add/remove hoạt động thông qua agent action policy, có xác nhận khi cần
- [ ] UI responsive và premium trên mọi breakpoint
- [ ] Deploy thành công trên AWS
- [ ] Có grounded Tier 1 cache cho FAQ/policy
- [ ] Có lightweight personalization/reranker + reason codes
- [ ] Có minimal ops/sales handoff inbox
- [ ] Có observability cho prompt/tool/cost/latency
- [ ] Có offline eval cơ bản và groundedness checks
- [ ] Tất cả test pass

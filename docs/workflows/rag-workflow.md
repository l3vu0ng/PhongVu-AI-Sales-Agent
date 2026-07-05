# RAG Workflow (Chunk → Embedding → Vector DB → Context)

**Ngày**: 2026-07-03  
**Mục tiêu**: Quy trình RAG cho sản phẩm và chính sách.

---

## Quy trình (Ingestion)

```
Approved Data Source (Phong Vũ API/CSV/Scrape)
  ↓
n8n Orchestration
  ↓
Python Worker
  1. Normalize: Clean data, typed schemas
  2. Validate: Check missing fields, data integrity
  3. Chunk: Split docs/products into chunks
  4. Embed: OpenAI text-embedding-3-small
  5. Version: Add data_version + last_updated
  ↓
PostgreSQL: Store raw data + metadata
  ↓
Qdrant: Store embeddings + chunks + payload filters
```

---

## Quy trình (Retrieval)

```
User Query
  ↓
Query Enhancement
  - Expand Vietnamese abbreviations
  - Extract structured filters (budget, category, etc.)
  ↓
Embed Query
  - OpenAI text-embedding-3-small
  ↓
Hybrid Search Qdrant
  - Vector similarity search
  - Payload filter (category, brand, price, stock, etc.)
  - Score fusion
  ↓
Rerank
  - Semantic relevance
  - Budget fit
  - Stock availability
  - Promotion eligibility
  - Session preferences
  ↓
Top-K Results (K=5-10)
  ↓
Build Context
  - Combine top chunks
  - Add source metadata (source_url, last_updated)
  ↓
Pass to LLM
```

---

## Chunking Strategy

### Product Chunks

| Chunk Type | Content                                                               |
| ---------- | --------------------------------------------------------------------- |
| 1          | Product Overview: name + brand + category + price + short description |
| 2          | Technical Specs: full specs JSON                                      |
| 3          | Reviews/Use Cases: review summary + recommended use                   |
| 4          | Warranty/Policy: warranty terms + return policy                       |

### Policy Chunks

| Chunk Type | Content                     |
| ---------- | --------------------------- |
| 1          | Warranty Policy by category |
| 2          | Return Policy               |
| 3          | Shipping Policy             |
| 4          | Promotion Terms             |

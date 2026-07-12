# Regex Intent Extraction And Structured Product Query

**Date**: 2026-07-11
**Status**: Draft for implementation planning
**Product**: Phong Vu AI Sales Agent
**Feature**: Use regex as deterministic intent extraction for better product search and recommendation

---

## 1. Problem Statement

The current product discovery flow can route a shopper request and call recommendation tools, but the search criteria are still too shallow. `extractCustomerCriteria` only extracts category, preferred brands, use case, and budget. `recommend_products` then calls catalog search mostly with category, brand, price, or a broad query string.

This makes realistic Vietnamese sales queries hard to satisfy:

```text
Em cần laptop dưới 30 triệu để học AI, train model local, nhẹ thì càng tốt, không lấy MacBook.
```

The system should understand the request as structured buying criteria, not as one long text search. Regex should be used to extract intent and constraints from the user message, then the database and reranker should use structured fields and scoring.

## 2. Decision

Build a deterministic search-intent extraction layer that turns natural language into a `ProductSearchCriteria` object.

The key decision is:

```text
Do use regex to extract intent, constraints, preferences, and exclusions.
Do not run large user-derived regex directly against every product name or description.
```

The first implementation should clone the idea from the provided docs, but narrow it for this repository:

1. Normalize Vietnamese and technical terms once.
2. Extract only useful commerce criteria for v1.
3. Merge criteria into existing session preferences.
4. Pass structured criteria into catalog search and reranking.
5. Keep broad text query as recall support, not as the only search strategy.

## 3. Current Code Context

| Area                | Existing file                                     | Current behavior                                                                                         |
| ------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tool registry       | `src/server/agent/toolRegistry.ts`                | Registers `search_products` and `recommend_products`, but has no dedicated criteria extraction tool.     |
| Intent routing      | `src/server/agent/pipeline/intentRouter.ts`       | Calls `extractCustomerCriteria` and stores only category, preferred brands, use case, and price max.     |
| Criteria extraction | `src/server/agent/pipeline/customerCriteria.ts`   | Uses direct regex patterns with mixed Vietnamese variants and broad use case labels.                     |
| Recommendation tool | `src/server/agent/tools/recommendProductsTool.ts` | Drops `query` when category or preferred brand exists, which can lose important intent terms.            |
| Reranker            | `src/server/recommendation/reranker.ts`           | Scores category, brand, budget, stock, rating, and exact `useCase` substring.                            |
| Supabase adapter    | `src/infrastructues/supabase/adapter.ts`          | Filters by category, brand, price, and `ilike` over name/brand/category.                                 |
| Demo catalog        | `src/infrastructues/demoCatalog.ts`               | Uses normalized text includes search for local fallback products.                                        |
| Session preferences | `src/core/types/agent.ts`                         | Supports budget/category/useCase/preferredBrands/rejectedBrands, but not hardware or search preferences. |
| Product type        | `src/core/types/domain.ts`                        | Product has `specs: Record<string, unknown>`, but no typed search/spec fields yet.                       |

## 4. Goals

- Make product discovery queries easier for the agent to understand and debug.
- Extract budget, category, use case, brand preferences, brand exclusions, and key hardware constraints from Vietnamese and English queries.
- Improve recommendations for laptop-heavy requests such as AI study, gaming, office, design, and portability.
- Avoid expensive or unsafe database-wide regex matching.
- Preserve the existing agent runtime, tool registry, and adapter-first architecture.
- Keep the implementation incremental so v1 can work before database schema expansion.

## 5. Non-Goals

- Do not build a full semantic search or embedding index in this PRD.
- Do not replace the LLM response generator.
- Do not make every regex match a hard filter.
- Do not support arbitrary user-provided regex.
- Do not require a full product schema migration for phase 1.
- Do not make the feature laptop-only forever; v1 can prioritize laptop signals, but interfaces must not block other categories.

## 6. Product Principle

Regex is a deterministic helper layer, not the recommendation engine.

Correct division of work:

```text
Regex:
- Extract budget
- Extract category
- Extract use case
- Extract explicit specs
- Extract brands and exclusions
- Extract preference strength

PostgreSQL/Supabase:
- Filter indexed fields
- Limit candidate set
- Avoid scanning full descriptions with regex

Reranker:
- Score soft preferences
- Resolve conflicts
- Explain reason codes

LLM:
- Clarify ambiguous requests
- Explain trade-offs
- Produce shopper-friendly Vietnamese response
```

## 7. Proposed Data Flow

```text
Raw user message
  -> normalizeSearchText
  -> extractProductSearchCriteria
  -> mergeSessionPreferences
  -> buildRecommendationQuery
  -> recommend_products
  -> commerce.searchProducts(structured filters + recall query)
  -> rankProducts(products, criteria)
  -> generateResponse
```

## 8. Proposed Interfaces

### 8.1 ProductSearchCriteria

Add a search-focused type under a new module:

```text
src/server/agent/search/productSearchCriteria.ts
```

Suggested shape:

```ts
export type ProductUseCase =
  | "office"
  | "study"
  | "programming"
  | "web_development"
  | "ai_cloud_development"
  | "ai_local"
  | "gaming"
  | "esports"
  | "aaa_gaming"
  | "graphic_design"
  | "photo_editing"
  | "video_editing"
  | "data_analytics"
  | "data_science"
  | "virtualization"
  | "portable"
  | "basic";

export type ProductSearchCriteria = {
  rawQuery: string;
  normalizedQuery: string;
  category?: string;

  useCases: ProductUseCase[];
  intentStrength?: "primary" | "normal" | "occasional";

  priceMin?: number;
  priceMax?: number;

  preferredBrands: string[];
  rejectedBrands: string[];

  ramMinGb?: number;
  ramPreferredGb?: number;
  storageMinGb?: number;
  dedicatedGpuRequired?: boolean;
  dedicatedGpuPreferred?: boolean;
  gpuVramMinGb?: number;

  displaySizeMin?: number;
  displaySizeMax?: number;
  refreshRateMin?: number;
  resolutionMin?: "fhd" | "qhd" | "4k";
  oledPreferred?: boolean;
  colorAccuratePreferred?: boolean;

  weightMaxKg?: number;
  portabilityPreferred?: boolean;
  batteryPreferred?: boolean;
  quietPreferred?: boolean;
  numericKeypadPreferred?: boolean;

  excludedFeatures: string[];
  softKeywords: string[];
};
```

### 8.2 Criteria Extraction Interface

Suggested module:

```text
src/server/agent/search/productCriteriaExtractor.ts
```

The external interface should stay small:

```ts
export function extractProductSearchCriteria(
  rawQuery: string,
): ProductSearchCriteria;
```

This should be a deep module: callers should not need to know every regex rule. They pass text in and receive structured criteria out.

### 8.3 Recommendation Context Extension

Extend `RecommendationContext` in `src/server/recommendation/reranker.ts`:

```ts
export type RecommendationContext = {
  priceMax?: number;
  priceMin?: number;
  category?: string;
  preferredBrands?: string[];
  rejectedBrands?: string[];
  useCase?: string;
  criteria?: ProductSearchCriteria;
};
```

This keeps backward compatibility while allowing the new criteria object to drive better scoring.

## 9. Extraction Rules For V1

V1 should not copy every rule from the source docs. Start with the highest-value rules for this catalog and agent.

### 9.1 Normalize Search Text

Create:

```text
src/server/agent/search/searchTextNormalizer.ts
```

Rules:

- Lowercase.
- Normalize Vietnamese accents.
- Convert `đ` to `d`.
- Normalize framework and technical terms:
  - `c++` -> `cpp`
  - `c#` -> `csharp`
  - `.net` -> `dotnet`
  - `node.js` -> `nodejs`
  - `next.js` -> `nextjs`
  - `react.js` -> `reactjs`
  - `machine-learning` -> `machine learning`
- Collapse punctuation and repeated whitespace.

Acceptance examples:

| Input                                     | Normalized output                        |
| ----------------------------------------- | ---------------------------------------- |
| `Laptop học AI, chạy C++ và máy ảo`       | `laptop hoc ai chay cpp va may ao`       |
| `Next.js developer cần máy dưới 25 triệu` | `nextjs developer can may duoi 25 trieu` |
| `Không lấy MacBook, ưu tiên ASUS`         | `khong lay macbook uu tien asus`         |

### 9.2 Budget Extraction

Replace or extend `extractBudgetMax` to support:

- `dưới 30 triệu`
- `duoi 30 trieu`
- `tầm 25tr`
- `khoảng 20-25 triệu`
- `ngân sách tối đa 30000000`
- `under 25 million`
- `below 20000000`

Rules:

- `priceMax` should be set for under/max/budget phrases.
- Ranges should set both `priceMin` and `priceMax` when clear.
- If only one amount appears without qualifier, treat it as `priceMax` for buying-intent queries.

### 9.3 Category Extraction

Keep current categories, but run patterns on normalized text:

- Laptop
- Monitor
- Desktop
- Headphones

Add synonyms gradually:

- Laptop: `laptop`, `notebook`, `macbook`, `may tinh xach tay`
- Monitor: `monitor`, `screen`, `display`, `man hinh`
- Desktop: `desktop`, `pc`, `may ban`, `may tinh ban`
- Headphones: `headphone`, `headset`, `earbud`, `tai nghe`

### 9.4 Use Case Extraction

Start with these v1 use cases:

| Use case               | Example signals                                                         | Default criteria                        |
| ---------------------- | ----------------------------------------------------------------------- | --------------------------------------- |
| `office`               | `van phong`, `excel`, `word`, `email`, `hop online`                     | 16GB RAM preferred, battery/quiet boost |
| `study`                | `hoc tap`, `sinh vien`, `student`, `di hoc`                             | 16GB RAM preferred, portability boost   |
| `programming`          | `lap trinh`, `coding`, `developer`, `vscode`, `android studio`          | 16-32GB RAM, mid CPU boost              |
| `web_development`      | `nextjs`, `reactjs`, `nodejs`, `frontend`, `backend`                    | 16-32GB RAM, SSD boost                  |
| `ai_cloud_development` | `ai agent`, `openai api`, `rag`, `chatbot`, `langchain`                 | 16-32GB RAM, CPU boost                  |
| `ai_local`             | `train model`, `local llm`, `ollama`, `cuda`, `pytorch cuda`, `comfyui` | 32GB RAM, GPU/VRAM boost                |
| `gaming`               | `gaming`, `choi game`, `laptop game`                                    | dedicated GPU boost, 144Hz boost        |
| `esports`              | `valorant`, `lol`, `cs2`, `dota 2`, `pubg`                              | mid GPU and refresh-rate boost          |
| `graphic_design`       | `photoshop`, `illustrator`, `figma`, `thiet ke do hoa`                  | color/display boost                     |
| `video_editing`        | `premiere`, `davinci`, `after effects`, `edit video`                    | 32GB RAM, GPU/storage boost             |
| `data_science`         | `data science`, `tensorflow`, `pytorch`, `jupyter`, `scikit learn`      | 32GB RAM, CPU/storage boost             |
| `virtualization`       | `may ao`, `vmware`, `virtualbox`, `docker`, `wsl2`                      | 32GB RAM, storage boost                 |
| `portable`             | `nhe`, `mong nhe`, `de mang`, `di chuyen`                               | weight/battery boost                    |
| `basic`                | `luot web`, `xem phim`, `youtube`, `dung gia dinh`                      | 8-16GB RAM, budget boost                |

Avoid broad pattern:

```ts
/\bai\b/i;
```

Use contextual patterns instead:

```ts
/\b(ai agent|tri tue nhan tao|machine learning|deep learning|train model|local llm|ollama|cuda)\b/i;
```

### 9.5 Explicit Spec Extraction

Extract exact or minimum requirements:

- RAM:
  - `ram 16gb`
  - `ít nhất 32gb ram`
  - `toi thieu 16gb`
- Storage:
  - `ssd 512gb`
  - `1tb`
  - `nvme`
- GPU:
  - `rtx 4050`, `rtx 4060`, `rtx 4070`
  - `card rời`
  - `gpu 8gb`
  - `vram 8gb`
- Display:
  - `144hz`, `165hz`
  - `oled`
  - `2k`, `4k`
  - `100% srgb`
- Weight:
  - `dưới 1.5kg`
  - `không quá 2kg`

Rule:

- Explicit spec phrases can become filters if the catalog supports the field.
- If the catalog does not support the field yet, keep them as reranker scoring signals.

### 9.6 Brand And Exclusion Extraction

Use normalized brand rules:

| Canonical brand | Signals                                                         |
| --------------- | --------------------------------------------------------------- |
| Apple           | `apple`, `macbook`, `mac book`                                  |
| ASUS            | `asus`, `rog`, `tuf`, `zenbook`, `vivobook`, `proart`           |
| Dell            | `dell`, `xps`, `inspiron`, `latitude`, `precision`, `alienware` |
| HP              | `hp`, `pavilion`, `envy`, `spectre`, `omen`, `victus`           |
| Lenovo          | `lenovo`, `thinkpad`, `ideapad`, `legion`, `loq`, `yoga`        |
| Acer            | `acer`, `aspire`, `nitro`, `predator`, `swift`                  |
| MSI             | `msi`, `katana`, `cyborg`, `prestige`, `creator`                |

Exclusion patterns:

```text
khong lay MacBook
khong muon Apple
loai ASUS
tru Dell
khong chon HP
```

Expected result:

```ts
{
  rejectedBrands: ["Apple"];
}
```

### 9.7 Preference Strength

Extract preference strength:

| Phrase type | Examples                                              | Behavior                    |
| ----------- | ----------------------------------------------------- | --------------------------- |
| Required    | `bắt buộc`, `phải có`, `nhất định`, `không thể thiếu` | Strong filter when possible |
| Preferred   | `ưu tiên`, `muốn`, `thích`, `quan trọng`              | Score boost                 |
| Optional    | `càng tốt`, `nếu có thì tốt`, `không bắt buộc`        | Small score boost           |
| Occasional  | `thỉnh thoảng`, `lâu lâu`, `game nhẹ`                 | Lower use-case weight       |
| Negative    | `không cần`, `không muốn`, `tránh`, `loại`            | Exclude or score penalty    |

Example:

```text
Laptop học tập, code web và thỉnh thoảng chơi Valorant.
```

Should not force high-end gaming. It should set:

```ts
{
  useCases: ["study", "web_development", "esports"],
  intentStrength: "occasional",
  dedicatedGpuPreferred: true
}
```

## 10. Search And Ranking Behavior

### 10.1 Candidate Recall

`commerce.searchProducts` should eventually accept more structured filters:

```ts
type ProductSearchParams = {
  category?: string;
  priceMin?: number;
  priceMax?: number;
  query?: string;
  brand?: string;
  excludedBrands?: string[];
  ramMinGb?: number;
  storageMinGb?: number;
  dedicatedGpuRequired?: boolean;
  gpuVramMinGb?: number;
  weightMaxKg?: number;
  refreshRateMin?: number;
  limit?: number;
};
```

Phase 1 can keep using current fields and pass the richer criteria only to reranker. Phase 2 can add database columns and indexed filters.

### 10.2 Do Not Drop Query Too Early

Current behavior in `recommendProductsTool` drops query when category or brand exists. Change this behavior.

Desired behavior:

- Keep `query` or `softKeywords` for recall/reranking.
- Use category/brand as filters only when they are explicit and not excluded.
- If exact filters return too few products, retry with softer filters before asking clarification.

### 10.3 Reranker Scoring

Add criteria-aware reason codes:

```text
budget_fit
category_match
brand_preference
brand_rejected_penalty
use_case_fit
ram_fit
storage_fit
gpu_fit
vram_fit
display_fit
portable_fit
battery_fit
quiet_fit
explicit_requirement_miss
soft_preference_match
over_budget
low_stock
in_stock
promotion_match
```

Scoring rules:

- Hard user exclusions should remove or heavily penalize products.
- Explicit budget should remain a filter where possible.
- Soft preferences should boost, not filter.
- Occasional gaming should not dominate the primary use case.
- If a product is over budget, keep it only when there are not enough in-budget options and mark `over_budget`.

## 11. Database And Index Strategy

### 11.1 Phase 1: No Schema Dependency

Use existing `Product.specs` and text fields for local scoring:

- Parse common spec values from `product.specs`.
- Fallback to normalized `name + description + specs`.
- Keep Supabase filters limited to current fields.

This gives immediate value without requiring migration.

### 11.2 Phase 2: Add Derived Search Columns

When ready, add derived columns to `products`:

```sql
ALTER TABLE products
ADD COLUMN IF NOT EXISTS use_case_tags text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS ram_gb integer,
ADD COLUMN IF NOT EXISTS storage_gb integer,
ADD COLUMN IF NOT EXISTS cpu_brand text,
ADD COLUMN IF NOT EXISTS cpu_model text,
ADD COLUMN IF NOT EXISTS cpu_score integer,
ADD COLUMN IF NOT EXISTS gpu_brand text,
ADD COLUMN IF NOT EXISTS gpu_model text,
ADD COLUMN IF NOT EXISTS gpu_score integer,
ADD COLUMN IF NOT EXISTS gpu_vram_gb integer,
ADD COLUMN IF NOT EXISTS has_dedicated_gpu boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS display_size numeric(4,1),
ADD COLUMN IF NOT EXISTS display_refresh_rate integer,
ADD COLUMN IF NOT EXISTS display_resolution text,
ADD COLUMN IF NOT EXISTS color_gamut_srgb integer,
ADD COLUMN IF NOT EXISTS is_oled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS weight_kg numeric(4,2),
ADD COLUMN IF NOT EXISTS battery_wh integer,
ADD COLUMN IF NOT EXISTS has_numeric_keypad boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ram_upgradeable boolean,
ADD COLUMN IF NOT EXISTS storage_upgradeable boolean;
```

Indexes:

```sql
CREATE INDEX IF NOT EXISTS idx_products_active_stock_price
ON products (stock_status, price_sale);

CREATE INDEX IF NOT EXISTS idx_products_category_price
ON products (category, price_sale);

CREATE INDEX IF NOT EXISTS idx_products_brand
ON products (brand);

CREATE INDEX IF NOT EXISTS idx_products_ram
ON products (ram_gb);

CREATE INDEX IF NOT EXISTS idx_products_storage
ON products (storage_gb);

CREATE INDEX IF NOT EXISTS idx_products_gpu
ON products (has_dedicated_gpu, gpu_vram_gb, gpu_score);

CREATE INDEX IF NOT EXISTS idx_products_weight
ON products (weight_kg);

CREATE INDEX IF NOT EXISTS idx_products_refresh_rate
ON products (display_refresh_rate);

CREATE INDEX IF NOT EXISTS idx_products_use_case_tags
ON products
USING gin (use_case_tags);
```

Optional name trigram index:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_products_name_trgm
ON products
USING gin (name gin_trgm_ops);
```

### 11.3 Avoid This

Do not query:

```sql
WHERE description ~* 'large dynamic regex'
```

Do not build regex from user input:

```ts
new RegExp(userInput);
```

## 12. Functional Requirements

### FR-01: Deterministic Normalization

The same raw query must always produce the same normalized text.

Acceptance:

- Vietnamese accents do not break matching.
- Technical terms normalize consistently.
- Punctuation and casing do not affect rule matching.

### FR-02: Criteria Extraction

The extractor must produce a `ProductSearchCriteria` object for every non-empty query.

Acceptance:

- No thrown error for noisy or unsupported text.
- Unknown signals remain in `softKeywords`.
- The extractor does not call external APIs.

### FR-03: Session Preference Merge

Extracted criteria must merge into current `SessionPreferences`.

Acceptance:

- New explicit values override old inferred values.
- Rejected brands are preserved.
- Category changes reset incompatible old preferences when needed.
- Missing values do not delete existing preferences.

### FR-04: Recommendation Tool Input

`recommend_products` must accept richer criteria without breaking existing tests.

Acceptance:

- Existing calls with only `query`, `category`, `priceMax`, or `preferredBrands` still work.
- New calls can include `criteria`.
- Query is not discarded just because category or brand exists.

### FR-05: Criteria-Aware Reranking

Reranker must score product fit using structured criteria.

Acceptance:

- Products violating rejected brand constraints are not top recommendations.
- AI-local requests prefer products with stronger GPU/RAM signals.
- Portable requests boost lower-weight or portability-matching products.
- Reason codes explain why products were selected.

### FR-06: Safe Database Filtering

Database filtering must use structured fields or existing safe query methods.

Acceptance:

- No dynamic regex from user input is passed to Postgres.
- No unbounded full-description regex scan is introduced.
- Query input continues to be sanitized for PostgREST `or` filters.

### FR-07: Observability

Debug trace should include extracted criteria when debug mode is enabled.

Acceptance:

- Trace records normalized query, matched rule IDs, and final criteria.
- Trace does not include secrets.
- Trace does not include arbitrary full product payloads unless already part of tool output.

## 13. Implementation Plan

| #   | Phase                               | Description                                                                        | Status  | Parallel | Depends |
| --- | ----------------------------------- | ---------------------------------------------------------------------------------- | ------- | -------- | ------- |
| 1   | Baseline tests                      | Lock current behavior and add failing tests for richer criteria extraction.        | pending | -        | -       |
| 2   | Normalizer                          | Add `normalizeSearchText` and tests for Vietnamese/technical query normalization.  | pending | -        | 1       |
| 3   | Criteria types and extractor        | Add `ProductSearchCriteria`, rules, merge helpers, and deterministic extractor.    | pending | -        | 2       |
| 4   | Intent router integration           | Replace shallow extraction path while keeping `SessionPreferences` compatibility.  | pending | -        | 3       |
| 5   | Recommendation tool integration     | Pass criteria into `recommend_products` and keep query terms for recall/reranking. | pending | with 6   | 4       |
| 6   | Criteria-aware reranker             | Add spec parsing, scoring boosts/penalties, and reason codes.                      | pending | with 5   | 4       |
| 7   | Supabase and demo adapter expansion | Add optional structured search params while preserving existing adapter calls.     | pending | -        | 5, 6    |
| 8   | Observability and evals             | Add trace metadata and eval cases for Vietnamese buying queries.                   | pending | -        | 7       |
| 9   | Database optimization               | Add derived columns, indexes, and ingestion/backfill strategy.                     | pending | -        | 8       |

## 14. Phase Details

### Phase 1: Baseline Tests

Goal: capture current behavior before changing extraction and recommendation.

Tasks:

- [ ] Add tests for current `extractBudgetMax`.
- [ ] Add tests for current `extractCustomerCriteria`.
- [ ] Add tests for `routeIntent` product discovery output.
- [ ] Add tests for `recommendProductsTool` preserving query behavior.
- [ ] Add tests for `rankProducts` reason codes.
- [ ] Add at least three failing target tests for new behavior:
  - `laptop dưới 30 triệu học AI train model local`
  - `không lấy MacBook, ưu tiên ASUS`
  - `thỉnh thoảng chơi Valorant, chủ yếu học tập`

Exit criteria:

- [ ] Baseline tests pass before implementation changes.
- [ ] Target tests fail for the expected reasons.

### Phase 2: Normalizer

Goal: make regex rules smaller and more stable.

Tasks:

- [ ] Create `src/server/agent/search/searchTextNormalizer.ts`.
- [ ] Implement `normalizeSearchText`.
- [ ] Normalize Vietnamese accents and `đ`.
- [ ] Normalize common technical terms.
- [ ] Add table-driven tests.
- [ ] Update existing extraction tests to use normalized text where appropriate.

Exit criteria:

- [ ] Same query with or without Vietnamese accents extracts the same criteria.
- [ ] Existing category/brand/use-case extraction does not regress.

### Phase 3: Criteria Types And Extractor

Goal: introduce the deep module that hides regex complexity.

Tasks:

- [ ] Create `src/server/agent/search/productSearchCriteria.ts`.
- [ ] Create `src/server/agent/search/productCriteriaRules.ts`.
- [ ] Create `src/server/agent/search/productCriteriaExtractor.ts`.
- [ ] Define rule type with `id`, `pattern`, `score`, and `apply`.
- [ ] Implement merge helpers:
  - [ ] `maxNumber`
  - [ ] `mergeUnique`
  - [ ] `mergeCriteria`
  - [ ] `applyExclusions`
- [ ] Add budget extractor.
- [ ] Add category extractor.
- [ ] Add brand and rejected brand extractor.
- [ ] Add v1 use-case extractor.
- [ ] Add explicit RAM/storage/GPU/display/weight extractors.
- [ ] Add preference-strength detection.
- [ ] Store matched rule IDs for debugging.

Exit criteria:

- [ ] Extractor produces deterministic criteria for all test prompts.
- [ ] No extractor test requires Supabase or OpenAI.
- [ ] No user input is compiled into a regex.

### Phase 4: Intent Router Integration

Goal: make product discovery use the richer criteria without breaking existing intent types.

Tasks:

- [ ] Update `ExtractedCustomerCriteria` or create a new bridge type.
- [ ] Convert `ProductSearchCriteria` into existing fields:
  - [ ] `category`
  - [ ] `budgetMax`
  - [ ] `preferredBrands`
  - [ ] `rejectedBrands`
  - [ ] `useCase`
- [ ] Update `extractCustomerCriteria` to delegate to `extractProductSearchCriteria`.
- [ ] Update `mergeSessionPreferences` to preserve rejected brands.
- [ ] Update `buildRecommendationQuery` to include useful soft keywords without duplicate noise.
- [ ] Add route tests for Vietnamese prompts.

Exit criteria:

- [ ] Existing intent router tests pass.
- [ ] Product discovery intent carries enough criteria for recommendation.
- [ ] Context/session preference behavior remains stable.

### Phase 5: Recommendation Tool Integration

Goal: pass richer criteria into catalog recall and ranking.

Tasks:

- [ ] Extend `RecommendationContext`.
- [ ] Update `createRecommendProductsTool` input parsing.
- [ ] Stop dropping `query` when category or preferred brand exists.
- [ ] Pass `criteria` to `rankProducts`.
- [ ] Add fallback recall behavior:
  - [ ] First search with safe structured filters.
  - [ ] If too few products, retry with softer filters.
  - [ ] Then let reranker decide final ordering.
- [ ] Add tests for query preservation.

Exit criteria:

- [ ] `recommend_products` can handle both old and new input shapes.
- [ ] Search still returns products when only broad text is available.
- [ ] Specific use-case terms are not lost before reranking.

### Phase 6: Criteria-Aware Reranker

Goal: make extracted criteria affect the final product order.

Tasks:

- [ ] Add safe spec parsing helpers for `Product.specs`.
- [ ] Parse RAM GB from specs/name/description.
- [ ] Parse storage GB/TB from specs/name/description.
- [ ] Parse GPU family and VRAM where available.
- [ ] Parse display refresh rate where available.
- [ ] Parse weight where available.
- [ ] Add score boosts for matching criteria.
- [ ] Add penalties for rejected brands and missed explicit requirements.
- [ ] Add reason codes for each criteria match.
- [ ] Adjust use-case scoring to account for primary vs occasional intent.
- [ ] Add tests for AI-local, portability, gaming, and rejected-brand cases.

Exit criteria:

- [ ] Top products make sense for common Vietnamese prompts.
- [ ] Reason codes are specific enough for response generation.
- [ ] Products are not filtered too aggressively when catalog data is incomplete.

### Phase 7: Supabase And Demo Adapter Expansion

Goal: allow structured search params without forcing immediate schema migration.

Tasks:

- [ ] Extend `CommerceAdapter.searchProducts` params type.
- [ ] Update Supabase adapter to accept new optional params.
- [ ] For unsupported DB columns, ignore filters safely and rely on reranker.
- [ ] Update demo catalog search to support rejected brands and optional structured filters.
- [ ] Keep current `/api/products` behavior compatible.
- [ ] Add adapter tests for old and new params.

Exit criteria:

- [ ] Existing product API tests pass.
- [ ] New optional params do not break Supabase queries.
- [ ] Demo catalog remains usable without database migration.

### Phase 8: Observability And Evals

Goal: make criteria extraction measurable.

Tasks:

- [ ] Add extracted criteria metadata to debug trace.
- [ ] Add matched rule IDs to trace in debug mode.
- [ ] Add eval cases under existing agent eval structure.
- [ ] Add cases for:
  - [ ] AI-local laptop under budget
  - [ ] rejected brand
  - [ ] student laptop with portability preference
  - [ ] occasional gaming
  - [ ] monitor size query
- [ ] Record no-match cases with final criteria and recall count.

Exit criteria:

- [ ] Developers can inspect why a recommendation happened.
- [ ] Eval suite detects regressions in intent extraction.
- [ ] Trace does not include sensitive data.

### Phase 9: Database Optimization

Goal: move from text/spec parsing to indexed query performance.

Tasks:

- [ ] Decide final derived product columns.
- [ ] Add SQL migration under `sql/schemas` or a new migration folder.
- [ ] Add indexes for price/category/brand/spec fields.
- [ ] Build a backfill script or ingestion update path from `specs`.
- [ ] Validate Supabase query plans for high-cardinality filters.
- [ ] Update adapter to use structured columns when present.
- [ ] Add fallback behavior if migration has not run.

Exit criteria:

- [ ] Structured filters run on indexed fields.
- [ ] No database-wide regex scan is required.
- [ ] Search latency is stable on larger product sets.

## 15. Test Plan

### Unit Tests

- [ ] `searchTextNormalizer.test.ts`
  - Vietnamese accents.
  - Technical term normalization.
  - Punctuation cleanup.
- [ ] `productCriteriaExtractor.test.ts`
  - Budget extraction.
  - Category extraction.
  - Brand preference and rejection.
  - AI-local vs AI-cloud.
  - RAM/storage/GPU/display/weight extraction.
  - Preference strength.
- [ ] `customerCriteria.test.ts`
  - Backward-compatible bridge fields.
  - Session preference merge.
- [ ] `reranker.test.ts`
  - Criteria-aware scoring.
  - Rejected brand penalty.
  - Occasional gaming weight.
  - Missing spec does not crash.

### Integration Tests

- [ ] `intentRouter.test.ts`
  - Product discovery intent includes richer criteria-derived fields.
- [ ] `recommendProductsTool.test.ts`
  - Query is preserved with category.
  - Criteria reaches reranker.
- [ ] `runtime.test.ts`
  - Vietnamese prompt returns grounded product cards.
  - No-match prompt asks clarification instead of hallucinating.
- [ ] Supabase adapter tests
  - Old params still work.
  - New params are accepted safely.

### Eval Cases

```text
Tôi cần laptop dưới 30 triệu để học AI, train model local, nhẹ càng tốt.
```

Expected:

- Category: Laptop.
- priceMax: 30000000.
- useCases include `ai_local`.
- RAM/GPU/storage signals present.
- Product recommendations prefer stronger GPU/RAM candidates.

```text
Không lấy MacBook, ưu tiên ASUS, dùng để code web dưới 25 triệu.
```

Expected:

- rejectedBrands include Apple.
- preferredBrands include ASUS.
- useCases include `web_development`.
- Top recommendations do not include Apple/MacBook.

```text
Chủ yếu học tập, thỉnh thoảng chơi Valorant.
```

Expected:

- useCases include `study` and `esports`.
- `study` remains primary.
- Gaming signal is a boost, not a high-end GPU hard filter.

## 16. Acceptance Criteria

- A Vietnamese shopping query can be normalized and converted into structured criteria.
- Regex rules are centralized in the search criteria module.
- No user-provided regex is compiled or sent to the database.
- `recommend_products` keeps useful query terms even when structured filters exist.
- Reranker uses criteria to produce clearer ordering and reason codes.
- Rejected brands are respected.
- AI-local and programming requests produce better-ranked laptop candidates than broad text search alone.
- Existing product discovery, visual fallback, and context tests do not regress.
- Debug mode shows extracted criteria and matched rules.

## 17. Risks And Mitigations

| Risk                                              | Likelihood | Impact | Mitigation                                                                 |
| ------------------------------------------------- | ---------- | ------ | -------------------------------------------------------------------------- |
| Regex rules become too large and hard to maintain | Medium     | High   | Keep rules grouped by concern and test each group.                         |
| Rules overfit laptop queries                      | Medium     | Medium | Keep type names product-generic and add category-specific rules gradually. |
| Hard filters remove too many valid products       | High       | High   | Treat most criteria as scoring signals until DB/data quality is proven.    |
| Product specs are inconsistent                    | High       | Medium | Use tolerant parsing and avoid crashing on unknown specs.                  |
| Query recall decreases after structured filters   | Medium     | High   | Keep soft recall query and retry with softer filters.                      |
| Vietnamese normalization causes false positives   | Medium     | Medium | Add table-driven tests and matched-rule trace.                             |
| Database migration delays implementation          | Medium     | Medium | Phase 1 works without schema changes.                                      |

## 18. Open Questions

- [ ] Which product categories should get full criteria support after laptops?
- [ ] Should `ProductSearchCriteria` live in `src/server/agent/search` or `src/server/recommendation`?
- [ ] Should criteria be stored directly in `AgentSalesContext.preferences`, or only derived each turn?
- [ ] How many products are needed in demo catalog to evaluate AI-local recommendations fairly?
- [ ] Should rejected brands be a hard exclusion or a strong penalty when the catalog is sparse?
- [ ] Should `use_case_tags` be generated during ingestion or maintained manually?

## 19. Decisions Log

| Decision       | Choice                                           | Alternatives                             | Rationale                                               |
| -------------- | ------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------- |
| Regex role     | Extract criteria only                            | Regex product descriptions directly      | Safer, faster, easier to debug.                         |
| Initial scope  | Normalize + extract + rerank before DB migration | Start with schema migration              | Gives value immediately and lowers migration risk.      |
| Interface      | `extractProductSearchCriteria(rawQuery)`         | Many small extractors exposed to callers | Keeps caller surface small and regex complexity local.  |
| Query handling | Preserve broad query as soft recall              | Drop query when category exists          | Prevents losing use-case terms like AI/local/gaming.    |
| Filters        | Soft by default                                  | Hard filter every matched term           | Avoids no-result failures from incomplete catalog data. |
| Observability  | Trace matched rule IDs in debug mode             | No trace                                 | Makes recommendation failures diagnosable.              |

## 20. Recommended Execution Order

```text
1. Add baseline and target tests.
2. Add normalizer.
3. Add criteria type and extractor.
4. Bridge extractor into existing customer criteria.
5. Pass criteria through recommendation tool.
6. Upgrade reranker scoring and reason codes.
7. Expand adapters with optional structured filters.
8. Add debug trace and evals.
9. Add database columns/indexes once value is proven.
```

Do not start with database regex search. The project will be easier to optimize if intent extraction, candidate recall, and ranking stay separate.

---

_Generated: 2026-07-11_
_Status: Draft - ready for implementation planning_

# Visual Product Discovery With Category Fallback

**Date**: 2026-07-11
**Status**: Draft for implementation planning
**Product**: Phong Vu AI Sales Agent
**Feature**: Image upload product recognition and fallback recommendation

---

## 1. Problem Statement

Users can upload product images in the chat, but the current backend does not truly analyze image pixels. The existing image flow stores the attachment and routes to `visual_product_discovery`, yet `find_products_from_image` only extracts signals from the user's text and the original file name. When the image has no useful text hint, the assistant often replies that it cannot process the image.

This breaks the promise shown in the chat UI: "upload a product photo and I will look for the closest match." The agent needs to identify a product when possible, and when exact model identification is not possible, it should still infer the product category and continue the sales consultation.

## 2. Decision

Build v1 as **vision extraction plus catalog-grounded fallback**:

1. Use an OpenAI vision-capable model to extract structured visual signals from uploaded product images.
2. Merge visual signals with user text and filename signals.
3. Search and rank products from the Supabase catalog only.
4. If the exact model is not identifiable, fall back to category-aware recommendations.
5. If category is also unclear, ask one concise clarification question.

Reverse image search and image embedding search are deferred. They can improve recall later, but they add more external dependencies and data-pipeline work than v1 needs.

## 3. Current Code Context

Relevant existing pieces:

| Area               | Existing file                                         | Current behavior                                                                                    |
| ------------------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Chat UI upload     | `src/components/chat/AIChatWidget.tsx`                | Supports selecting/pasting images, uploads pending image, sends `attachmentId` to `/api/chat`.      |
| Upload API         | `src/app/api/chat/upload/route.ts`                    | Validates JPG/PNG/WEBP, stores attachment through Supabase, returns `attachmentId` and preview URL. |
| Chat input parsing | `src/server/agent/chatInput.ts`                       | Accepts `message`, `sessionId`, and optional `attachmentId`.                                        |
| Intent routing     | `src/server/agent/pipeline/intentRouter.ts`           | Routes any request with `attachmentId` to `visual_product_discovery`.                               |
| Intent handling    | `src/server/agent/pipeline/intentHandler.ts`          | Calls `find_products_from_image`, then returns clarification or ranked products.                    |
| Image tool         | `src/server/agent/tools/findProductsFromImageTool.ts` | Uses filename/text signals, then catalog recall. Does not inspect actual image content.             |
| Signal extraction  | `src/server/agent/image-search/signalExtraction.ts`   | Extracts brand/category/model tokens from text only.                                                |
| Catalog recall     | `src/server/agent/image-search/catalogRecall.ts`      | Searches catalog and scores matches using extracted signals.                                        |
| Attachment store   | `src/server/agent/image-search/attachmentStore.ts`    | Can create short-lived signed URLs for vendor access.                                               |

## 4. Goals

- Identify likely products from uploaded images when visual evidence is strong.
- Return product cards from the existing catalog, not hallucinated products.
- Fall back to category-based recommendations when the model cannot identify the exact product.
- Use existing upload, attachment, intent, tool registry, product card, and recommendation flows where possible.
- Store analysis metadata for debugging and evaluation without exposing raw internal traces to shoppers.

## 5. Non-Goals

- No reverse image search across the public web in v1.
- No image embedding index in v1.
- No claim that the exact model is known unless the match is high confidence.
- No product facts, price, stock, or warranty claims from the vision model.
- No new frontend redesign beyond clearer image-analysis states if needed.
- No real payment, checkout, or cart behavior changes.

## 6. Primary User Flow

### Flow A: Exact or near-exact product recognition

1. Shopper uploads a product image and optionally adds text.
2. Chat sends `attachmentId` to `/api/chat`.
3. Agent routes to `visual_product_discovery`.
4. Image tool loads the attachment and creates a short-lived signed URL.
5. Vision extractor returns structured signals such as category, brand, model text, visible text, color, and confidence.
6. Catalog recall ranks matching products.
7. If confidence is high or medium, agent returns a short answer plus product cards.

Example response intent:

> This looks closest to these laptop models in our catalog.

### Flow B: Category fallback

1. Shopper uploads an image of a laptop, but model/brand cannot be identified.
2. Vision extractor confidently detects `category = Laptop`.
3. Agent uses existing text criteria if present, such as "AI study under 25 million VND".
4. Agent calls recommendation flow for laptop recommendations using budget/use case.
5. If budget or use case is missing, agent asks one follow-up question.

Example response intent:

> I cannot identify the exact model, but it appears to be a laptop. For AI study under 25 million VND, these are the best matches.

### Flow C: No usable visual signal

1. Shopper uploads an unclear image.
2. Vision extractor returns low confidence and no reliable category.
3. Agent asks for one hint: product type, brand, or model.

Example response intent:

> I cannot tell what product this is. What type of product is it?

## 7. Functional Requirements

### 7.1 Vision Signal Extraction

Add a server-side visual extraction layer under `src/server/agent/image-search/`.

Suggested module:

```text
src/server/agent/image-search/visualSignalExtraction.ts
```

It should:

- Accept an uploaded attachment record and optional user query.
- Create a short-lived signed URL using existing attachment store or commerce adapter support.
- Call an OpenAI vision-capable model through a narrow provider interface.
- Request structured JSON only.
- Validate the model output with Zod.
- Normalize signals into the existing `ExtractedProductSignals` shape plus confidence metadata.
- Never trust the vision model for price, stock, promotions, warranty, or availability.

Initial output shape:

```ts
type VisualProductSignals = {
  category?: string;
  categoryConfidence: "high" | "medium" | "low";
  brand?: string;
  brandConfidence?: "high" | "medium" | "low";
  series?: string;
  modelCode?: string;
  visibleText: string[];
  color?: string;
  formFactor?: string;
  productTypeDescription?: string;
  tokens: string[];
  uncertaintyReasons: string[];
};
```

### 7.2 Vision Provider Boundary

Add a provider boundary separate from the current text-only `LLMProviderClient`.

Suggested module:

```text
src/server/ai/openaiVisionProvider.ts
```

Suggested interface:

```ts
type VisionProviderClient = {
  extractProductSignals(params: {
    imageUrl: string;
    userQuery?: string;
    detail?: "low" | "high" | "auto";
  }): Promise<VisualProductSignals>;
};
```

Provider rules:

- Use `OPENAI_API_KEY`.
- Add `OPENAI_VISION_MODEL` as optional env override.
- Prefer `detail: "high"` for v1 product identification.
- Keep prompt and schema local to the provider.
- Treat malformed model output as low-confidence extraction, not as a fatal chat failure.
- Before implementation, verify the latest official OpenAI image-input syntax. As of this PRD, official docs describe image inputs through Responses API and Chat Completions, with a `detail` parameter for balancing cost and fidelity: https://developers.openai.com/api/docs/guides/images-vision

### 7.3 Merge Visual and Text Signals

Extend existing signal extraction instead of replacing it.

Input sources should be merged in this priority order:

1. User text, because the shopper may know the brand/model.
2. Vision OCR/model text, because visible labels can be strong evidence.
3. Vision category/brand inference.
4. Original filename.

Merge rules:

- A model code from user text or OCR should outrank general visual inference.
- Category from user text should override vision category if explicit.
- Conflicts should be stored in `uncertaintyReasons`.
- The merged signal object should remain compatible with `recallCatalogMatches`.

### 7.4 Catalog Matching

Keep product grounding inside existing catalog tools.

Matching behavior:

- Use `recallCatalogMatches` for candidate retrieval and scoring.
- Add visual reason codes where useful:
  - `visual_category_match`
  - `visual_brand_match`
  - `visual_model_text_match`
  - `visual_category_fallback`
- Return at most 3 product cards for recommendation flow.
- Return at most 4 products if comparison flow is later added for images.

Initial confidence policy:

| Condition                                                     | Outcome                          |
| ------------------------------------------------------------- | -------------------------------- |
| Model code or visible text matches a catalog product strongly | `matched`, high confidence       |
| Brand + category + token overlap produce good catalog matches | `matched`, medium confidence     |
| Category is medium/high but model match is weak               | category fallback recommendation |
| No category and no usable text/brand/model                    | clarification                    |

### 7.5 Category Fallback Recommendation

When image recognition cannot identify a catalog product but category is reliable:

- Reuse existing product discovery/recommendation logic instead of creating a separate recommendation path.
- Build a recommendation query from:
  - user message,
  - detected category,
  - session preferences,
  - extracted budget/use case.
- If the user has already provided budget and use case, return recommendations immediately.
- If budget or use case is missing and the category benefits from those constraints, ask one short follow-up question.

For the active test prompt:

```text
I need a laptop for AI study under 25 million VND.
```

If an uploaded image is recognized only as a laptop, the system should still recommend laptop options under 25 million VND for AI study.

### 7.6 Response UX

The existing product cards can stay.

Required message behavior:

- Exact/near match: state that these are the closest catalog matches.
- Category fallback: state that exact model was not identified, then continue with useful recommendations.
- Clarification: ask one question only.
- Do not expose tool names, trace names, JSON, signed URLs, or provider details to the shopper.
- Respect the current response language policy in the agent prompt. A separate language PRD can change English-only behavior if needed.

### 7.7 Attachment Analysis Metadata

Store image analysis in the existing attachment `analysis` field.

Suggested shape:

```ts
type AttachmentVisualAnalysis = {
  stage: "vision_extraction" | "catalog_recall" | "category_fallback";
  visionProvider: "openai";
  visualSignals: VisualProductSignals;
  mergedSignals: ExtractedProductSignals;
  topScore?: number;
  matchedProductIds: string[];
  fallbackReason?: "weak_model_match" | "category_only" | "no_visual_signal";
};
```

Privacy rules:

- Store structured signals and product IDs, not raw image bytes.
- Do not log signed image URLs to observability tools.
- Keep the existing attachment TTL behavior.
- If user-facing privacy disclosure is added later, mention that uploaded images may be sent to the configured AI vision provider for product analysis.

## 8. Technical Design

### 8.1 Proposed Data Flow

```text
AIChatWidget
  -> POST /api/chat/upload
  -> attachment stored in Supabase bucket
  -> POST /api/chat { attachmentId, message? }
  -> routeChatIntent: visual_product_discovery
  -> handleIntent
  -> find_products_from_image
  -> visualSignalExtraction
  -> openaiVisionProvider
  -> merge with text/filename signals
  -> recallCatalogMatches
  -> matched products OR category fallback OR clarification
  -> generateResponse
  -> product_cards / clarification payload
```

### 8.2 Module Changes

| Module                                                    | Change                                                                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `src/server/agent/image-search/types.ts`                  | Add visual signal types, confidence enum, and optional trace fields.                     |
| `src/server/agent/image-search/visualSignalExtraction.ts` | New module for provider call, JSON validation, and normalization.                        |
| `src/server/ai/openaiVisionProvider.ts`                   | New OpenAI vision provider wrapper.                                                      |
| `src/server/agent/tools/findProductsFromImageTool.ts`     | Use visual extraction before catalog recall; implement category fallback.                |
| `src/server/agent/image-search/signalExtraction.ts`       | Add merge helper for visual + text signals.                                              |
| `src/server/agent/image-search/catalogRecall.ts`          | Add visual reason codes and confidence support if needed.                                |
| `src/server/agent/pipeline/intentHandler.ts`              | Route category fallback into recommendation behavior without duplicating business logic. |
| `src/server/agent/pipeline/responseGenerator.ts`          | Ensure visual fallback response is grounded and shopper-friendly.                        |
| `.env.example`                                            | Add `OPENAI_VISION_MODEL` and any cost/timeout knobs used by implementation.             |

### 8.3 Error Handling

| Error                                | User-facing behavior                                      | Internal status                                        |
| ------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------ |
| Attachment missing                   | Ask user to upload again                                  | `failed` or `no_match` with `attachment_not_found`     |
| Signed URL generation fails          | Ask user to try another upload                            | `failed`                                               |
| Vision provider timeout/error        | Fall back to text/filename signals; if none, ask for hint | `failed` with provider error redacted                  |
| Vision JSON malformed                | Treat as low-confidence extraction                        | `no_match` or fallback                                 |
| Catalog search empty                 | Ask for budget/brand/model hint                           | `no_match`                                             |
| Category only but no budget/use case | Ask one follow-up question                                | `analyzing` -> `no_match` or `matched` after next turn |

### 8.4 Observability

The debug trace should show:

- `hasAttachment = true`
- vision extraction attempted
- provider success/failure without raw signed URL
- extracted category/brand/model confidence
- recall queries count
- matched product IDs
- fallback reason

Production logs must avoid raw image data and signed URLs.

## 9. Success Metrics

| Metric                           | Target                   | How measured                                                           |
| -------------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| Image request non-dead-end rate  | >= 80%                   | Image chats ending in product cards or a useful category follow-up     |
| Exact/near match precision       | >= 70% on small eval set | Manual/eval-labeled uploaded product images                            |
| Category fallback usefulness     | >= 80%                   | Category-only evals return relevant product cards or correct follow-up |
| Hallucinated product rate        | 0%                       | Responses only include catalog product cards                           |
| Vision provider failure recovery | 100% graceful            | Provider failure test returns clarification, not 500                   |
| P95 image handling latency       | <= 8s for v1 demo        | API route timing/tracing                                               |

## 10. Acceptance Criteria

- Uploading a clear product image can produce product cards from catalog.
- Uploading a laptop image with no visible model can still trigger laptop recommendations when the user provides budget/use case.
- Uploading a laptop image plus "I need a laptop for AI study under 25 million VND" returns laptop product cards under the budget when catalog data exists.
- If no exact model is identified, the assistant does not pretend it knows the exact model.
- If category is unclear, the assistant asks exactly one short clarification question.
- Tool output and final answer never invent price, stock, warranty, or promotions from visual inference.
- Attachment analysis records visual signals, merged signals, matched product IDs, and fallback reason.
- Provider failures do not crash `/api/chat`.

## 11. Implementation Plan

| #   | Phase                             | Description                                                                                                                     | Status  | Depends |
| --- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| 1   | Contracts and tests first         | Define visual signal types, provider interface, and mocked unit tests for exact match/category fallback/provider failure.       | pending | -       |
| 2   | OpenAI vision provider            | Implement provider wrapper with structured JSON parsing, timeout handling, and env config.                                      | pending | 1       |
| 3   | Visual extraction module          | Create signed URL flow, prompt/schema normalization, merge text + vision + filename signals.                                    | pending | 2       |
| 4   | Image tool fallback behavior      | Update `findProductsFromImageTool` to call visual extraction, perform catalog recall, and return category fallback when needed. | pending | 3       |
| 5   | Intent/recommendation integration | Reuse recommendation flow for category fallback without duplicating ranking logic.                                              | pending | 4       |
| 6   | Response and UX polish            | Ensure messages clearly distinguish exact match vs closest match vs category fallback.                                          | pending | 5       |
| 7   | Eval and regression coverage      | Add API/tool/component tests and at least one agent eval case for laptop image + AI study budget.                               | pending | 6       |
| 8   | Documentation and env             | Update `.env.example` and relevant docs with vision config and privacy note.                                                    | pending | 7       |

### Test Plan

Automated tests:

- `src/tests/server/agent/image-search/visualSignalExtraction.test.ts`
  - parses valid provider output
  - normalizes noisy visible text
  - handles malformed provider output as low confidence
- `src/tests/server/agent/tools/findProductsFromImageTool.test.ts`
  - exact model match returns `matched`
  - category-only image returns fallback recommendation path
  - provider failure asks for a hint instead of throwing
- `src/tests/app/api/chat.route.test.ts`
  - image request does not 500 when provider fails
  - image + budget/use case can return product cards
- `src/tests/components/chat/AIChatWidget.test.tsx`
  - image upload flow still sends `attachmentId`
  - product cards render after visual response
- Agent eval case:
  - uploaded laptop image + "AI study under 25 million VND" should return grounded laptop recommendations.

Verification commands:

```bash
pnpm test
pnpm run typecheck
pnpm run lint
pnpm run eval:agent
```

## 12. Risks And Mitigations

| Risk                                   | Likelihood | Impact | Mitigation                                                                                                        |
| -------------------------------------- | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| Vision model guesses wrong exact model | Medium     | High   | Use confidence thresholds; phrase low-confidence output as closest matches; ground final choices in catalog only. |
| Latency increases chat response time   | Medium     | Medium | Use short-lived URL, timeout, small response schema, and configurable detail level.                               |
| Cost rises with image requests         | Medium     | Medium | Add `OPENAI_VISION_MODEL`, detail config, max upload size, and trace token/cost once available.                   |
| Catalog data lacks matching products   | Medium     | High   | Fallback to category recommendation or one clarification question.                                                |
| Prompt returns non-JSON                | Medium     | Medium | Use schema validation and low-confidence fallback.                                                                |
| Sensitive image data leaks into logs   | Low        | High   | Never log signed URLs or raw image bytes; store only structured analysis.                                         |

## 13. Open Questions

- Should the shopper-facing assistant stay English-only for this feature, or should a later language PRD switch the agent to Vietnamese?
- Should v1 expose a small "closest match" confidence label in the UI, or keep confidence only in the text response?
- What is the minimum labeled image eval set size for the demo: 10, 25, or 50 uploaded images?
- Should category fallback recommendations update session preferences immediately, or only after the user confirms the category?

## 14. Decisions Log

| Decision                     | Choice                                    | Alternatives                                  | Rationale                                                                  |
| ---------------------------- | ----------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| v1 approach                  | OpenAI vision extraction + catalog recall | Reverse image search, image embeddings        | Fastest path using existing architecture and product cards.                |
| Exact-model failure behavior | Fall back to category recommendation      | Hard fail, human handoff                      | User explicitly wants both recognition and category fallback.              |
| Product grounding            | Supabase catalog only                     | Let model name products from memory           | Prevents hallucinated product facts and keeps commerce data authoritative. |
| Provider boundary            | Separate `VisionProviderClient`           | Extend text-only `LLMProviderClient` directly | Keeps image-specific schema, timeout, and URL handling isolated.           |
| Web search                   | Out of scope for v1                       | Search public web for similar image           | Adds latency and external-data risk before core flow works.                |
| Image embeddings             | v2 candidate                              | Build catalog image index now                 | More powerful later, but requires image data pipeline and vector sync.     |

---

_Generated: 2026-07-11_
_Status: Draft - ready for review before implementation planning_

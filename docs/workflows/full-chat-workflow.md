# Full Chat Workflow (User Query → LLM → Response)

**Ngày**: 2026-07-03  
**Mục tiêu**: Flow đầy đủ từ người dùng nhập query đến khi nhận được response.

---

## Quy trình

```
User Query (text + optional file upload)
  ↓
Frontend (Next.js)
  - Show typing indicator
  - Upload file to FastAPI (if any)
  - Send query + file to `/api/agent/chat`
  ↓
FastAPI Backend
  ↓
1. Preprocessing
  - Check greeting (only IF ELSE here!)
    IF "xin chào" / "chào" / "hi" / "hello" → Greet back
    ELSE → Proceed to LLM
  - If file upload: Call `read_document` or `analyze_image` tool
  ↓
2. Conversation Memory
  - Get last 20 messages from Redis
  - Get user session preferences (budget, category, etc.)
  ↓
3. Intent Router (GPT-4o-mini)
  - Classify query intent:
    • FAQ/Policy → Tier 1 (GPT-4o-mini)
    • Product Search/Stock/Price → Tier 2 (GPT-4o-mini + tools)
    • Recommendation/Comparison/Compatibility → Tier 3 (GPT-4o + tools)
  ↓
4. Tool Calling (if needed)
  - Call internal tools via Tool Registry
  - Guardrails: Validate tool inputs/outputs
  - Grounded checks: Ensure tool results are used for dynamic claims
  ↓
5. RAG Retriever (if needed)
  - Chunk query + context
  - Embed query (OpenAI text-embedding-3-small)
  - Hybrid search Qdrant (vector + payload filter)
  - Rerank results
  ↓
6. LLM Completion
  - Build prompt: System prompt + conversation history + tool results + RAG context
  - Call LLM (GPT-4o-mini or GPT-4o)
  - Stream response to frontend
  ↓
7. Postprocessing
  - Parse structured UI payload (product cards, comparison table, etc.)
  - Log to Langfuse + PostgreSQL events table
  - Update conversation memory in Redis + PostgreSQL
  ↓
8. Frontend
  - Render streaming text
  - Render structured UI components (product cards, etc.)
  - Stop typing indicator
  - Capture user feedback (thumbs up/down)
  ↓
End
```

---

## Greeting Logic (ONLY IF ELSE ALLOWED!)

```python
def is_greeting(query: str) -> bool:
    greetings = ["xin chào", "chào", "hi", "hello", "hey"]
    return any(g in query.lower() for g in greetings)

def get_greeting_response() -> str:
    return "Xin chào! Tôi là trợ lý bán hàng AI của Phong Vũ. Bạn cần tìm sản phẩm gì hôm nay?"
```

---

## No Mock Data Rule

- **KHÔNG dùng mock data AI tạo ra**
- **Tất cả dữ liệu sản phẩm/giá/tồn kho/khuyến mãi** phải từ PostgreSQL/Supabase/cloud data
- **RAG content** phải từ Qdrant (chứa real product docs/policies)
- **Nếu thiếu dữ liệu**: Call `handoff_to_human` tool

# Sponsor SDK Integration (Terminal3, TinyFish, BytePlus, etc.)

**Ngày**: 2026-07-03  
**Mục tiêu**: Tích hợp các SDK/API từ nhà tài trợ cho AI Agent.

---

## Nhà tài trợ & Công dụng

| Nhà tài trợ   | SDK/API                | Mục đích                                  | Phase    |
| ------------- | ---------------------- | ----------------------------------------- | -------- |
| **OpenAI**    | OpenAI Python SDK      | LLM, Function Calling, Embeddings, Vision | MVP      |
| **BytePlus**  | BytePlus V-START SDK   | Recommendation/Search engine              | Phase 3+ |
| **Terminal3** | Terminal3 Agent SDK    | Agent orchestration (optional)            | Phase 2+ |
| **TinyFish**  | TinyFish Agent SDK     | Agent platform (optional)                 | Phase 2+ |
| **Antitech**  | Antitech API           | Backup LLM                                | Phase 2+ |
| **Virtuals**  | Virtuals Inference API | Backup inference                          | Phase 2+ |
| **Langfuse**  | Langfuse Python SDK    | LLM Observability                         | MVP      |
| **Agora**     | Agora RTC + ConvoAI    | Voice STT/TTS                             | Phase 6  |

---

## Tool Definitions (Sponsor Tools)

### `get_byteplus_recommendations`

- **Mục đích**: Lấy recommendations từ BytePlus Recommend
- **Input**: `user_session_id: str, product_id: Optional[UUID], query: Optional[str]`
- **Output**: List recommended `Product` objects
- **Phase**: Phase 3+

### `get_terminal3_agent_response`

- **Mục đích**: Orchestrate agent via Terminal3 SDK (optional fallback)
- **Input**: `query: str, context: dict`
- **Output**: Agent response
- **Phase**: Phase 2+ (optional)

### `langfuse_trace`

- **Mục đích**: Trace LLM calls via Langfuse
- **Input**: `trace_name: str, input: dict, output: dict, model: str, token_count: int, latency: float`
- **Output**: Trace ID
- **Phase**: MVP

---

## Code Pattern (Langfuse Example)

```python
from langfuse import Langfuse

langfuse = Langfuse()

def langfuse_trace(trace_name: str, input: dict, output: dict, model: str, token_count: int, latency: float):
    trace = langfuse.trace(name=trace_name, input=input, output=output)
    trace.generation(
        name=trace_name,
        model=model,
        input=input,
        output=output,
        usage={"total": token_count},
        latency=latency
    )
    return trace.id
```

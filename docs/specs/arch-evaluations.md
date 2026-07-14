# Architectural Review & Evaluation: PhongVu AI Sales Agent

Bản đánh giá này được thực hiện dưới góc nhìn của một **Solution Architect (Kiến trúc sư giải pháp)**, nhằm phân tích cấu trúc hiện tại của dự án PhongVu AI Sales Agent, giải mã cảm giác "thiếu liên kết" (fragmented/disconnected) và đưa ra các đề xuất cải tiến cấu trúc để hệ thống hoạt động gắn kết, mở rộng tốt hơn.

---

## 1. Cảm giác "thiếu liên kết" bắt nguồn từ đâu?

Nhận định của bạn là hoàn toàn chính xác. Hệ thống hiện tại đang sử dụng mô hình **Lai ghép (Hybrid Architecture)** giữa **Heuristic Rule-based (Quy tắc cứng)** và **LLM-based Generation (Sinh phản hồi bằng AI)**.

Sự thiếu liên kết thể hiện rõ nhất qua mô hình **"Dual-Brain" (Hai bộ não)**:

1. **Bộ não Quyết định (Deterministic Router):** [intentRouter.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/pipeline/intentRouter.ts) sử dụng Regex và các hàm chuỗi thủ công để phân loại ý định người dùng (Intent). Sau đó, [intentHandler.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/pipeline/intentHandler.ts) thực thi cứng các tool tương ứng.
2. **Bộ não Giao tiếp (LLM Renderer):** LLM (OpenAI) chỉ xuất hiện ở bước cuối cùng tại [responseGenerator.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/pipeline/responseGenerator.ts). Nó hoàn toàn không có quyền quyết định sẽ chạy tool nào hoặc giải quyết bài toán ra sao, mà chỉ đóng vai trò "dịch" kết quả trung gian (`ActionResult` & `Evidence`) thành câu thoại tiếng Việt tự nhiên.

Sự tách rời này làm cho hệ thống có cảm giác hoạt động như các đường ống (pipes) độc lập được hàn lại với nhau một cách cưỡng ép, thay vì một tác nhân thông minh tự nhiên (Autonomous Agent).

---

## 2. 4 Điểm yếu Kiến trúc Cốt lõi (Architectural Smells)

### 2.1. Sự cô lập của TinyFish Orchestrator (Siloed Execution)

- **Hiện trạng:** `TinyFish` cào dữ liệu độc lập bên trong `ManagementOrchestrator` trước khi bước vào luồng xử lý chính. Nó lấy URL từ tin nhắn, cào dữ liệu bên ngoài, rồi đẩy kết quả dưới dạng `Evidence`.
- **Vấn đề:**
  - `TinyFish` chạy song song và hoàn toàn mù tịt về trạng thái cơ sở dữ liệu nội bộ (catalog sản phẩm, giỏ hàng hiện tại).
  - Nó không được thiết kế như một **Tool** mà hệ thống có thể chủ động gọi khi cần, mà giống như một bộ lọc tiền xử lý (pre-processor) cưỡng ép chạy mỗi khi có URL và keyword.

### 2.2. Cơ chế Router bằng Regex quá cứng nhắc và dễ gãy (Fragile Routing)

- **Hiện trạng:** Việc xác định Intent dựa hoàn toàn vào các hàm kiểm tra chuỗi regex như `wantsAddToCart`, `wantsRemoveFromCart`, `wantsComparison`...
- **Vấn đề:**
  - Khách hàng không nói chuyện theo cấu trúc cố định. Nếu người dùng nói: _"Thêm cho mình con chuột gaming lúc nãy vào giỏ với"_, regex có thể nhận diện được. Nhưng nếu họ nói: _"Lấy con đầu tiên bỏ vào giỏ nha"_, regex có thể thất bại hoặc parse sai lệch thông số.
  - Phụ thuộc quá nhiều vào `selectedIndex` (chỉ số sản phẩm được hiển thị trước đó), dẫn đến việc lưu vết trạng thái cực kỳ thủ công và dễ mất đồng bộ.

### 2.3. Quản lý trạng thái phân tán (Scattered State Management)

- **Hiện trạng:** Session context (`AgentSalesContext`) chứa thông tin về sở thích khách hàng (preferences), trạng thái thu thập thông tin còn thiếu (pending fields), và danh sách sản phẩm gợi ý gần nhất (`lastRecommendation`).
- **Vấn đề:**
  - Việc cập nhật ngữ cảnh diễn ra rải rác bên trong nhiều nhánh rẽ của [intentHandler.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/pipeline/intentHandler.ts) và được hydrate/merge thủ công tại [runtime.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/runtime.ts).
  - Khi có lỗi ghi dữ liệu (ví dụ database timeout), context bị mất kết nối giữa các lượt chat (như mô phỏng trong `contextWriteFailure.test.ts`).

### 2.4. Cấu trúc thư mục chưa chuẩn hóa (Directory Layout Smells)

- Có thư mục tên là `src/infrastructues` (viết sai chính tả chữ **Infrastructures**).
- Sự phân chia giữa `src/core/types` và `src/types` chưa thực sự rõ ràng về mặt ranh giới miền dữ liệu (Domain Boundary).

---

## 3. Sơ đồ Kiến trúc Hiện tại (As-Is) vs. Kiến trúc Đề xuất (To-Be)

### Kiến trúc Hiện tại: Luồng xử lý tuần tự cưỡng ép

```mermaid
graph TD
    User([Khách hàng]) -->|1. Tin nhắn| Router[Intent Router - Regex]
    Router -->|2. Intent| Orchestrator[Management Orchestrator]
    Orchestrator -->|3. Có URL? Chạy song song| TinyFish[TinyFish SDK]
    Orchestrator -->|4. Kết quả cào| Handler[Intent Handler]
    Router -->|5. Intent| Handler
    Handler -->|6. Gọi các API cụ thể| Tools[(Tool Registry)]
    Handler -->|7. Gom sản phẩm + Evidence| LLM[LLM Generator]
    LLM -->|8. Câu trả lời tự nhiên| User
```

### Kiến trúc Đề xuất: Luồng xử lý hướng Agent (Agentic Tool-Calling)

```mermaid
graph TD
    User([Khách hàng]) -->|1. Tin nhắn + Context| Agent[LLM Agent Core]
    Agent -->|2. Tự động lập kế hoạch và gọi| Tools[(Unified Tool Registry)]
    subgraph Tools
        Catalog[Tìm sản phẩm DB]
        TinyFishTool[TinyFish Web Search]
        Cart[Quản lý giỏ hàng]
        RAG[RAG Knowledge]
    end
    Tools -->|3. Trả kết quả/Evidence| Agent
    Agent -->|4. Phản hồi trực tiếp| User
```

---

## 4. Đề xuất cải tiến Kiến trúc (Architectural Roadmap)

Để giải quyết triệt để sự thiếu liên kết này, chúng ta nên tái cấu trúc theo lộ trình 3 giai đoạn:

### Giai đoạn 1: Chuẩn hóa Codebase (Short-term)

1. **Sửa lỗi chính tả thư mục:** Đổi tên thư mục `src/infrastructues` thành `src/infrastructure` để đúng chuẩn.
2. **Tập trung hóa State Manager:** Thay vì cập nhật trực tiếp `AgentSalesContext` ở khắp nơi trong `intentHandler.ts`, hãy xây dựng một lớp `AgentStateManager` hoặc `SessionStateManager` riêng biệt để quản lý việc đọc, ghi, cập nhật sở thích (preferences) và các trường thông tin còn thiếu.

### Giai đoạn 2: Tích hợp TinyFish vào Tool Registry (Medium-term)

- Chuyển đổi `TinyFish` từ một Orchestrator chạy song song thành một **Tool hợp lệ** trong [toolRegistry.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/toolRegistry.ts) (ví dụ đặt tên là `web_browse_and_extract`).
- Chỉ khi nào Intent xác định cần duyệt web hoặc so sánh ngoài catalog, hệ thống mới gọi tool này.

### Giai đoạn 3: Chuyển đổi sang LLM Tool-Calling (Long-term)

- **Loại bỏ Regex Router:** Thay vì dùng Regex ở [intentRouter.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/pipeline/intentRouter.ts), hãy sử dụng cơ chế **Function Calling / Tool Calling** trực tiếp từ OpenAI hoặc Gemini.
- LLM sẽ nhận danh sách Tools (tìm sản phẩm, thêm giỏ hàng, so sánh, duyệt web qua TinyFish) kèm theo mô tả chi tiết. LLM sẽ tự động phân tích câu nói của User để quyết định gọi Tool nào, lấy tham số nào, từ đó loại bỏ hoàn toàn các lỗi phân tích chuỗi thủ công.

---

## Kết luận

Hệ thống hiện tại hoạt động rất tốt đối với các kịch bản chuẩn (Golden Path) nhờ các bài test phủ rộng. Tuy nhiên, nó mang nặng tính **hướng thủ tục (procedural)** hơn là **hướng Agent (agentic)**. Chuyển dịch dần từ Rule-based sang LLM Tool-Calling và hợp nhất TinyFish thành một Tool thông thường sẽ giúp kiến trúc PhongVu AI Sales Agent trở nên vô cùng gắn kết và mạnh mẽ.

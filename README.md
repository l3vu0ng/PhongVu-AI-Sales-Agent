# Phong Vu AI Sales Agent

## 1. Giới thiệu (Introduction)

Phong Vu AI Sales Agent là một trợ lý bán hàng AI ưu tiên tương tác văn bản (text-first) dành cho hệ thống Phong Vũ. Phiên bản hiện tại là một ứng dụng Next.js nguyên khối (single codebase), sử dụng OpenAI để xử lý phản hồi, Supabase để quản lý dữ liệu thương mại, tích hợp tính năng tìm kiếm sản phẩm qua hình ảnh, và tuỳ chọn theo dõi (tracing) bằng Langfuse.

### Tính năng hiện có

- Trò chuyện dạng văn bản kết hợp các câu trả lời gợi ý ngắn gọn.
- Tải hình ảnh lên để tìm kiếm và khám phá sản phẩm trực tiếp trong khung chat.
- Hỗ trợ hiển thị thẻ sản phẩm (product cards), các thao tác với giỏ hàng và luồng thanh toán.
- Các phản hồi được tạo ra thông qua tools (Tool-driven), đảm bảo tính chính xác dựa trên dữ liệu danh mục sản phẩm của công ty (grounded).
- Đánh giá độ chính xác của agent (Deterministic agent evals) tại thư mục `evals/` và `src/tests/server/agent/evals`.

### Kiến trúc hệ thống

| Lớp (Layer)   | Công nghệ                       | Ghi chú                                                    |
| ------------- | ------------------------------- | ---------------------------------------------------------- |
| App           | Next.js App Router + TypeScript | UI, API routes, server logic, và tests được gom chung repo |
| LLM           | OpenAI                          | Runtime chính để sinh phản hồi giao tiếp với khách hàng    |
| Commerce data | Supabase                        | Lưu trữ sản phẩm, hội thoại, tệp đính kèm và đơn hàng      |
| Observability | Langfuse                        | Tuỳ chọn tracing và giám sát hệ thống                      |
| Testing       | Vitest                          | Bao phủ Component, API, runtime và eval                    |

---

## 2. Hướng dẫn cài đặt (Setup)

### Yêu cầu môi trường

- **Node.js**: Phiên bản tương thích với Next.js mới nhất (khuyến nghị 18.x trở lên).
- **Package Manager**: Dự án sử dụng `pnpm` (phiên bản 9.0.0+).

### Cài đặt thư viện (Dependencies)

Clone mã nguồn về máy, mở terminal tại thư mục gốc và chạy lệnh sau để cài đặt các gói phụ thuộc:

```bash
pnpm install
```

### Cấu hình biến môi trường (Environment Variables)

Tạo file cấu hình local bằng cách copy từ file mẫu:

```bash
cp .env.example .env.local
```

Sau đó, mở file `.env.local` và điền các thông tin cần thiết:

**Các biến bắt buộc:**

- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `OPENAI_API_KEY`

**Các biến tuỳ chọn:**

- `OPENAI_MODEL` (model sử dụng, mặc định tuỳ thuộc vào setup)
- `OPENAI_BASE_URL` (nếu bạn sử dụng proxy hoặc custom endpoint)
- `LANGFUSE_SECRET_KEY`
- `LANGFUSE_PUBLIC_KEY`
- `LANGFUSE_HOST`

---

## 3. Hướng dẫn chạy chương trình (Run)

### Chạy môi trường Phát triển (Development)

```bash
pnpm dev run
```

Sau khi server khởi động thành công, mở trình duyệt và truy cập [http://localhost:3000](http://localhost:3000).

### Kiểm tra chất lượng mã nguồn (Quality Gates)

Dự án được cấu hình sẵn các công cụ để kiểm tra code. Chạy các lệnh dưới đây trước khi commit hoặc gộp code:

```bash
pnpm test             # Chạy toàn bộ các unit tests
pnpm run typecheck    # Kiểm tra các lỗi kiểu dữ liệu (TypeScript)
pnpm run lint         # Kiểm tra lỗi cú pháp và tiêu chuẩn code bằng ESLint
pnpm run format:check # Kiểm tra định dạng code bằng Prettier
pnpm run eval:agent   # Chạy bộ đánh giá (evaluations) cho Agent
```

---

## 4. Vai trò của TinyFish & Luồng Hoạt Động Hệ Thống (TinyFish & System Workflow)

### TinyFish là gì và thực sự làm gì trong dự án?

`TinyFish` là một tác nhân duyệt web/thu thập dữ liệu (web automation/crawling agent) được tích hợp vào Phong Vu AI Sales Agent qua SDK `@tiny-fish/sdk`.
Khi khách hàng gửi một tin nhắn chứa liên kết (URL) kèm theo yêu cầu kiểm tra/phân tích (ví dụ: _scan, crawl, check, analyze..._), `TinyFish` sẽ trực tiếp truy cập vào đường dẫn đó, tải nội dung trang web, phân tích cấu trúc DOM và trích xuất các thông tin quan trọng như:

- **Tóm tắt nội dung trang (summary)**
- **Tiêu đề trang (title)**
- **Thông tin sản phẩm (products)**: Tên sản phẩm, giá bán...

Kết quả trích xuất được chuyển đổi thành cấu trúc `Evidence` (bằng chứng tin cậy) và đưa vào ngữ cảnh (context) của LLM (OpenAI) để trả lời chính xác câu hỏi của người dùng dựa trên dữ liệu thực tế từ liên kết đó.

### Sơ đồ Luồng Hoạt Động (System Workflow Diagram)

Dưới đây là luồng xử lý chi tiết từ khi User gửi tin nhắn đến khi hệ thống trả về kết quả:

```mermaid
sequenceDiagram
    autonumber
    actor User as Khách hàng (User)
    participant UI as Giao diện Chat (UI)
    participant RT as Agent Runtime
    participant MO as Management Orchestrator
    participant TF as TinyFish Orchestrator (TinyFish SDK)
    participant API as TinyFish API (Web Crawler Agent)
    participant LLM as OpenAI (LLM Provider)

    User->>UI: Gửi tin nhắn chứa URL + từ khóa (VD: "Phân tích link này: https://phongvu.vn/...")
    UI->>RT: chat(input)
    Note over RT: Phân loại Intent (Intent Classification)<br/>& Hydrate Context
    RT->>MO: run({ intent, rawMessage, context })
    Note over MO: Kiểm tra điều kiện:<br/>Có URL + trigger word?
    alt Có URL & trigger word hợp lệ (analyze, browse, check, crawl, extract, inspect, read, scrape, visit)
        MO->>TF: orchestrate(goal, context)
        TF->>API: Stream agent execution (url, goal)
        Note over API: Truy cập trang web, cào dữ liệu,<br/>trích xuất sản phẩm & tóm tắt...
        API-->>TF: Trả về progress event & kết quả COMPLETE
        TF-->>MO: Trả về kết quả trích xuất (rawResult)
        Note over MO: Chuyển đổi kết quả thành Evidence (source: "tinyfish")
        MO-->>RT: Trả về OrchestrationRunResult (chứa Evidence)
    else Không thỏa mãn điều kiện hoặc không có API key
        MO-->>RT: Trả về undefined
    end
    Note over RT: Chạy handleIntent & gộp Evidence từ TinyFish (nếu có)
    RT->>LLM: generateResponse(intent, actionResult, ...)
    Note over LLM: LLM tổng hợp thông tin từ Evidence<br/>để viết câu trả lời chuẩn xác
    LLM-->>RT: Câu trả lời hoàn chỉnh (message, payloads)
    Note over RT: Lưu tin nhắn của User & Assistant vào DB (Supabase)
    RT-->>UI: Trả về AgentChatResponse
    UI-->>User: Hiển thị câu trả lời & các thẻ sản phẩm gợi ý
```

### Chi tiết các bước xử lý dữ liệu:

1. **Phát hiện yêu cầu (Trigger detection):**
   Trong [management.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/orchestrators/management.ts), hàm `shouldUseUrlAutomation` sử dụng regex để nhận diện xem tin nhắn có chứa URL và có chứa các từ khóa hành động trong bộ `TINYFISH_TRIGGER_PATTERN` (ví dụ: _analyze, crawl, extract, read..._) hay không.
2. **Kích hoạt TinyFish Orchestrator:**
   Nếu đủ điều kiện và cấu hình `TINYFISH_API_KEY` được thiết lập, `createTinyFishOrchestrator` trong [tinyfish.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/orchestrators/tinyfish.ts) sẽ được gọi.
3. **Thực thi Automation:**
   TinyFish SDK gửi yêu cầu stream tới TinyFish API (`client.agent.stream({ url, goal })`). Hệ thống lắng nghe các sự kiện `PROGRESS` và lưu lại kết quả `COMPLETE` cuối cùng (chứa danh sách sản phẩm, tiêu đề hoặc tóm tắt).
4. **Tích hợp làm dữ liệu cơ sở (Grounding Evidence):**
   Kết quả trích xuất được đóng gói thành một đối tượng `Evidence` có dạng:
   ```typescript
   {
     source: "tinyfish",
     sourceUrl: url,
     dataVersion: "tinyfish-url-automation",
     lastUpdated: new Date(),
     confidence: 0.7,
     content: "Extract products: Tên Sản Phẩm - Giá Tiền",
   }
   ```
5. **Sinh câu trả lời (Response Generation):**
   `Agent Runtime` trong [runtime.ts](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/server/agent/runtime.ts) truyền danh sách `Evidence` này vào hàm sinh phản hồi (`generateResponse`). LLM sẽ đọc phần `Evidence` này để đưa ra câu trả lời tự nhiên và có dẫn chứng đáng tin cậy cho khách hàng.

---

## Tác giả

- Thai Tran Le
- Vuong Vo Le

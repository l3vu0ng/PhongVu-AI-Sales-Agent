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

## Tác giả

- Thai Tran Le
- Vuong Vo Le

# Phong Vu AI Sales Agent - Project Overview

**Ngày**: 2026-07-03  
**Trạng thái**: In Progress  
**Mục tiêu**: Xây dựng sản phẩm thực tế có thể có người dùng thật — không phải demo hackathon đơn giản.

---

## Cấu trúc Tài liệu Dự án

| Tệp / Thư mục | Mô tả | Ngôn ngữ |
|---|---|---|
| `docs/prds/01-project_overview.md` | PRD chính (yêu cầu sản phẩm, kế hoạch hackathon, ràng buộc) | Tiếng Việt |
| `docs/superpowers/specs/2026-07-03-phongvu-ai-sales-agent-design.md` | Thiết kế kỹ thuật chi tiết | Tiếng Anh |
| `docs/tasks/` | Danh sách nhiệm vụ theo từng giai đoạn | Tiếng Việt |
| `docs/tool-calling/` | Tool calling docs (PostgreSQL, Document Reading, Sponsor SDKs) | Tiếng Việt |
| `docs/workflows/` | Workflow docs (Full Chat, RAG) | Tiếng Việt |
| `docs/data-handling/` | Data handling docs (No Mock Data, File Upload) | Tiếng Việt |
| `GEMINI.ARCHIVED.md` | Tệp gốc (đã lưu trữ) | Tiếng Việt |

---

## Tổng quan Dự án

Phong Vu AI Sales Agent là trợ lý bán hàng AI hội thoại cho nền tảng thương mại điện tử Phong Vũ, tập trung vào **dịch vụ tư vấn mua sắm hướng dẫn (guided buying assistant)** thay vì chatbot hỗ trợ thông thường.

### Nguyên tắc Cốt lõi
- **Agent là core runtime**: Tất cả luồng mua hàng của người dùng đều đi qua agent runtime (không bypass qua CRUD API trực tiếp).
- **Dữ liệu thực tế (Consumer-real)**: Mọi thông tin giá, tồn kho, khuyến mãi, bảo hành đều phải từ nguồn dữ liệu công ty có xác thực, không tự suy diễn từ LLM.
- **Giải thích rõ ràng**: Mọi đề xuất sản phẩm đều phải có reason code, giải thích trade-off.
- **NO MOCK DATA**: Không dùng dữ liệu fake AI tạo ra — tất cả từ cloud/real data (PostgreSQL, Qdrant, etc.)
- **ONLY ONE IF ELSE**: Chỉ dùng if else cho greeting (xin chào, chào, hi, hello), còn hết gọi LLM.

### Công nghệ chính
- **Frontend**: Next.js (App Router)
- **Backend**: Python FastAPI
- **LLM**: OpenAI GPT-4o (complex reasoning), GPT-4o-mini (routing/FAQ)
- **Database**: PostgreSQL (AWS RDS), Qdrant (vector DB), Redis (cache)
- **Voice**: Agora RTC + ConvoAI (Phase 6)
- **Deploy**: AWS (ECS Fargate, RDS, ElastiCache, S3, CloudFront)
- **Observability**: Langfuse
- **Sponsor SDKs (Phase 2+)**: BytePlus, Terminal3, TinyFish, Antitech, Virtuals

---

## Liên kết nhanh
- [PRD Chính (Tiếng Việt)](./prds/01-project_overview.md)
- [Design Spec (Tiếng Anh)](./superpowers/specs/2026-07-03-phongvu-ai-sales-agent-design.md)
- [Task Breakdowns](./tasks/)
- [Tool Calling Docs](./tool-calling/)
- [Workflow Docs](./workflows/)
- [Data Handling Docs](./data-handling/)

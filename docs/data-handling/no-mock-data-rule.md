# No Mock Data Rule

**Ngày**: 2026-07-03  
**Quy tắc**: **KHÔNG dùng dữ liệu mock AI tạo ra** — tất cả phải từ cloud/real data!

---

## Được phép

✅ **Dữ liệu từ cloud**: PostgreSQL (AWS RDS), Supabase, Qdrant Cloud  
✅ **Dữ liệu từ nguồn chính thức**: Phong Vũ API, CSV/DB export từ BTC  
✅ **Scraped data**: Bright Data/Apify scraping (nếu không có API)  
✅ **Greeting**: IF ELSE chào hỏi (DUY NHẤT một chỗ dùng IF ELSE!)  
✅ **Exception handling**: IF ELSE cho error/exception

---

## KHÔNG được phép

❌ **Mock data AI tạo**: Không tự tạo sản phẩm, giá, tồn kho, khuyến mãi  
❌ **Hardcode dữ liệu**: Không fix cứng dữ liệu sản phẩm vào code  
❌ **LLM tự suy diễn facts**: Không để LLM trả lời giá/tồn kho/khuyến mãi từ memory  
❌ **Mock tool responses**: Không fake tool results

---

## Hành động khi thiếu dữ liệu

Nếu không có dữ liệu:

1. Call `handoff_to_human` tool
2. Thông báo cho người dùng: "Xin lỗi, tôi hiện không có thông tin này. Đang kết nối bạn với nhân viên hỗ trợ..."
3. Ghi log vào events table + Langfuse

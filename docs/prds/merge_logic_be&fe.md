# Kế hoạch kết nối Logic Core vào Giao diện (Next.js Storefront)

Kế hoạch này mô tả các bước chi tiết để kết nối phần logic lõi (Core Agent, Agora Voice SDK, Supabase database, Cart logic) vào giao diện storefront vừa được merge từ nhánh `ui_design`.

---

## User Review Required

> [!IMPORTANT]
> Cần cài đặt thêm thư viện client-side cho Agora là `agora-rtc-sdk-ng` để thực hiện cuộc gọi Voice trực tiếp trên trình duyệt.
> Ngoài ra, cơ chế đồng bộ giỏ hàng (Cart Sync) sẽ đồng bộ dữ liệu giữa `localStorage` (phục vụ giao diện storefront) và bảng `cart_items` trong Supabase (phục vụ các tool của AI Agent ở server-side).

---

## Open Questions

> [!NOTE]
>
> 1. Khi người dùng thực hiện cuộc gọi Voice với Agent, chúng ta có hiển thị lịch sử cuộc trò chuyện bằng văn bản song song trong khung chat không?
> 2. Có cần tự động hiển thị popup xác nhận thêm giỏ hàng (Action Confirmation) khi AI tự chạy tool `add_to_cart` thành công không?

---

## Proposed Changes

### 1. Đồng bộ hóa Giỏ hàng (Cart Sync)

Hiện tại, giao diện storefront lưu trữ giỏ hàng ở `localStorage` (`phongvu-storefront-cart`), trong khi AI Agent ở server-side đọc và thêm sản phẩm thông qua bảng `cart_items` trong Supabase. Chúng ta cần tạo cầu nối đồng bộ.

#### [NEW] [route.ts](file:///C:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/app/api/cart/sync/route.ts)

- Tạo API endpoint `POST /api/cart/sync` nhận `sessionId` và danh sách sản phẩm hiện tại của giỏ hàng ở client-side.
- API sẽ cập nhật (overwrite hoặc merge) danh sách này vào bảng `cart_items` của Supabase.
- Đồng thời trả về giỏ hàng mới nhất từ database.

#### [MODIFY] [useCart.ts](file:///C:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/lib/useCart.ts)

- Thêm cơ chế tự động gọi API `/api/cart/sync` để đồng bộ lên Supabase mỗi khi giỏ hàng local thay đổi (thêm, sửa số lượng, xóa).
- Cập nhật lại giỏ hàng local nếu có cập nhật từ server (khi AI tự thêm sản phẩm qua chat).

---

### 2. Tích hợp Chat Agent vào Giao diện

#### [MODIFY] [AIChatWidget.tsx](file:///C:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/components/chat/AIChatWidget.tsx)

- **Session Persistence**: Sử dụng `getSessionId()` để lấy hoặc tạo ngẫu nhiên một `sessionId` từ `localStorage`. Gửi `sessionId` này trong tất cả các request đến `/api/chat`.
- **Hỗ trợ các loại hiển thị phản hồi của AI (AgentPayload)**:
  - `product_cards`: Hiển thị danh sách card sản phẩm đẹp mắt có link chi tiết (Đã có, cần tối ưu).
  - `comparison`: Render giao diện so sánh thông số các sản phẩm side-by-side với cột ưu/nhược điểm (`pros/cons`).
  - `clarification`: Hiển thị câu hỏi làm rõ kèm các nút lựa chọn nhanh (Pills). Khi người dùng nhấn sẽ tự động gửi text lựa chọn đó làm tin nhắn tiếp theo.
  - `action_confirmation`: Hiển thị hộp thoại xác nhận khi AI muốn thực hiện hành động nhạy cảm (như thêm sản phẩm vào giỏ).
    - Có 2 nút "Đồng ý" (gọi `/api/cart/confirm` với `confirmed: true` và cập nhật giỏ hàng local) và "Hủy bỏ" (gọi `/api/cart/confirm` với `confirmed: false`).

---

### 3. Tích hợp Voice Agent (Agora RTC)

#### [MODIFY] [package.json](file:///C:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/package.json)

- Thêm dependency `"agora-rtc-sdk-ng": "^4.22.0"` để hỗ trợ truyền tải âm thanh thời gian thực (RTC) từ trình duyệt.

#### [MODIFY] [AIChatWidget.tsx](file:///C:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/src/components/chat/AIChatWidget.tsx)

- Thêm nút "Gọi trợ lý" (hình điện thoại/micro) trên header của khung chat.
- Khi người dùng nhấn nút gọi:
  1. Mở một giao diện cuộc gọi (overlay hiển thị sóng âm và trạng thái).
  2. Gọi API `/api/voice/token` để lấy RTC Token và tên kênh (`channelName`).
  3. Gọi API `/api/voice/agent` để kích hoạt AI Agent tham gia vào kênh đó.
  4. Sử dụng `AgoraRTC` client để kết nối vào kênh, mở micro của người dùng và phát âm thanh phản hồi của Kimi Agent.
  5. Cho phép người dùng tắt/bật mic hoặc tắt cuộc gọi bất cứ lúc nào.

---

## Verification Plan

### Automated Tests

- Chạy bộ test kiểm thử tích hợp cho API sync: `pnpm test`
- Chạy typecheck và lint để đảm bảo tính an toàn của mã: `pnpm run typecheck && pnpm run lint`

### Manual Verification

- Mở trình duyệt, mở khung chat, yêu cầu AI: "Hãy so sánh laptop ASUS và Dell" -> Kiểm tra giao diện so sánh (`comparison`).
- Yêu cầu AI: "Thêm sản phẩm laptop ASUS vào giỏ hàng" -> Kiểm tra hiển thị hộp thoại xác nhận (`action_confirmation`). Nhấn "Đồng ý" và kiểm tra xem giỏ hàng trên Header có tăng số lượng sản phẩm lên không.
- Nhấn nút "Gọi trợ lý" và nói thử qua micro để kiểm tra kết nối thoại với Kimi.

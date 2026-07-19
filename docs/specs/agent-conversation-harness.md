# Agent Conversation Harness Assessment

## Scope

Không thể chứng minh chatbot xử lý đúng mọi câu khách hàng có thể tạo ra. Gate thực tế hơn là kiểm thử theo nhóm hành trình, các bất biến an toàn và lỗi phụ thuộc. Tài liệu này đánh giá agent ở hai góc nhìn: khách hàng tiềm năng và AI engineering.

## Customer assessment

| Hành vi                                | Trước nâng cấp                                                                          | Sau nâng cấp                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Nhu cầu rõ ràng trong một câu          | Tốt: trả tối đa ba lựa chọn có evidence                                                 | Giữ nguyên                                                           |
| Nhu cầu thiếu thông tin qua nhiều lượt | Có thể recommend ngay sau khi chỉ nhận budget, dù trước đó đã hỏi cả budget và use case | Giữ phase `qualification` đến khi đủ field đã hỏi                    |
| “Sản phẩm thứ hai” rồi “thêm cái này”  | Xem được sản phẩm thứ hai nhưng lượt sau có thể mất tham chiếu                          | Lưu `focusedProductId`, cart proposal dùng đúng sản phẩm vừa xem     |
| Câu hỏi bảo hành, đổi trả, trả góp     | Có thể bị hiểu thành tìm sản phẩm                                                       | Route sang `knowledge_search`, chỉ gọi knowledge tool                |
| Câu ngoài phạm vi                      | Có thể gọi recommendation tool vô ích                                                   | Route sang `recovery`, không chạm commerce tool                      |
| Khách yêu cầu nhân viên                | Chưa được kiểm thử end-to-end                                                           | Gọi governed handoff tool và trả payload `handoff`                   |
| Planner khi khách chưa trả lời đủ      | Có thể bỏ qua deterministic workflow và recommend sớm                                   | Plan bị policy từ chối, deterministic clarification tiếp quản        |
| Tool lỗi trước khi bắt đầu execute     | Một số lỗi validation/policy không xuất hiện trong trace                                | Mọi call được gắn `callId`; lỗi pre-execution cũng có trace thất bại |

Điểm mạnh còn giữ nguyên:

- Product facts, giá, tồn kho và khuyến mãi đi qua evidence.
- Cart mutation cần confirmation và được xử lý ở endpoint xác nhận riêng.
- Checkout data nhạy cảm vẫn là ranh giới người dùng phải tự nhập.
- Visual search, catalog fallback và LLM fallback đã có đường lui.

## Responsibility layers

```text
ChatInput
  -> context retrieval / SessionStateService
  -> directSalesTurn
       intent + sales phase + qualification gaps + focused product
  -> management enrichment (URL automation, optional)
  -> phase-aware LLM planner (optional, read-only allowlist)
  -> guarded tool executor
       schema -> role/approval policy -> hooks -> execution -> trace
  -> deterministic intent handler / planner result normalization
  -> grounded response generator
  -> message and context persistence
```

`directSalesTurn` là seam điều phối chính. Caller chỉ cần đưa `ChatInput` và `AgentSalesContext`; implementation che giấu việc resolve tham chiếu sản phẩm, field qualification và phase. Runtime, planner và test harness cùng dùng kết quả này.

`SessionStateService` sở hữu preference, pending action, recommendation set và focused product. Router không tự đọc database. Tool executor tiếp tục sở hữu validation, authorization và lifecycle telemetry.

## Sales phases

| Phase            | Trách nhiệm                                      | Tool behavior                                       |
| ---------------- | ------------------------------------------------ | --------------------------------------------------- |
| `opening`        | Chào và định hướng nhu cầu                       | Không gọi commerce tool                             |
| `qualification`  | Thu thập field đã hỏi còn thiếu                  | Planner không được execute plan                     |
| `recommendation` | Tìm và xếp hạng sản phẩm                         | Recommendation/knowledge enrichment read-only       |
| `consideration`  | Chi tiết, so sánh, policy, stock/price/promotion | Chỉ tool read-only phù hợp intent                   |
| `conversion`     | Đề xuất thay đổi giỏ                             | Planner không được gọi write tool; cần confirmation |
| `checkout`       | Giữ privacy boundary                             | Không tự điền hoặc submit dữ liệu                   |
| `recovery`       | Ngoài phạm vi hoặc cần người hỗ trợ              | Không tìm sản phẩm vô ích                           |

## Harness coverage

Scenario harness kiểm tra sau mỗi lượt:

- phase và payload khách hàng nhận được;
- tool bắt buộc gọi và tool tuyệt đối không được gọi;
- preference/pending/focused product đã persist;
- planner được chấp nhận hay bị policy từ chối;
- tool failure có mã lỗi trong trace và trả về clarification an toàn.

Các hành trình hiện có:

1. Laptop chung chung -> budget -> use case -> recommendation.
2. Recommendation -> chi tiết sản phẩm thứ hai -> thêm “cái này” vào giỏ.
3. Planner cố recommend trong qualification và bị từ chối.
4. Planner recommendation hợp lệ, sau đó deterministic workflow tiếp quản follow-up/cart.
5. Planner tạo arguments sai schema, trace ghi `INVALID_ARGUMENTS` và deterministic workflow tiếp quản.
6. Câu hỏi warranty đi knowledge path, không đi product recommendation.
7. Câu ngoài phạm vi không chạm commerce.
8. Khách yêu cầu nhân viên tạo handoff thật qua governed tool.
9. Catalog lỗi tạo failed tool trace và customer-safe fallback.

## Remaining risks and next harness increments

Các khoảng trống nên triển khai tiếp theo, theo thứ tự ưu tiên:

1. Constraint correction: “không ASUS nữa”, tăng/giảm budget, đổi category giữa chuỗi.
2. Ambiguous references: “cái rẻ hơn”, “con nhẹ nhất”, “hai mẫu đầu”, tham chiếu sau nhiều topic.
3. Tool resilience: timeout, retry budget, circuit breaker, partial success khi một trong nhiều read tool lỗi.
4. Grounding verifier: kiểm tra mọi claim giá/spec/stock trong visible response có evidence tương ứng.
5. Adversarial Vietnamese: typo, không dấu, slang, code-switching và prompt injection trong user/evidence.
6. Stateful concurrency: hai request cùng session, duplicate confirm, stale price/stock và action expiry.
7. Production replay: ẩn danh transcript thật, phân nhóm failure và đưa lại thành scenario fixture.

Go/no-go cho rollout rộng nên dựa trên pass rate theo nhóm hành trình, grounded-claim rate, tool error rate, phase transition accuracy và P95 latency; không chỉ dựa trên “tool đã được gọi”.

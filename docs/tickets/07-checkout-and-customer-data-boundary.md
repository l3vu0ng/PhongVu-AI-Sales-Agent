# 07 - Checkout And Customer Data Boundary

**What to build:** The agent may guide the shopper through checkout, but it must not fill shipping information, payment information, submit checkout, or directly edit customer-owned database state.

**Blocked by:** 05 - Confirmed Cart Product Actions.

**Status:** ready-for-agent

- [x] The agent can explain checkout steps after a cart action is confirmed.
- [x] The agent refuses or redirects requests to fill shipping fields for the shopper.
- [x] The agent refuses or redirects requests to fill payment fields for the shopper.
- [x] The agent does not submit checkout or place an order.
- [x] The UI copy around checkout guidance makes the customer-only boundary clear.
- [x] Tests verify shipping, payment, and submit-checkout requests are not performed by the agent.

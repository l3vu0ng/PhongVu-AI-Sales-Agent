# 01 - Active Recommendation Product Actions

**What to build:** After the agent recommends the default three products, the response should also expose a structured product-action prompt so the shopper can continue with actions like opening all products, opening one product, comparing, checking stock, checking price, checking promotions, or preparing a cart action.

**Blocked by:** None - can start immediately.

**Status:** ready-for-agent

- [x] A recommendation response keeps exactly three active recommendation products when at least three matching products are available.
- [x] The assistant response includes a follow-up prompt equivalent to "Do you want to open all the products?"
- [x] The response exposes product action suggestions as structured payload data, not only prose.
- [x] Product action suggestions include open all products, open product detail, compare products, check stock, check price, check promotions, and add to cart.
- [x] Existing recommendation behavior and product card rendering remain intact.
- [x] Runtime or API tests verify that recommendation responses include the active product action payload.

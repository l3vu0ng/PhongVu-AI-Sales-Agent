# 04 - Compare And Check Product Facts

**What to build:** A shopper can ask the agent to compare recommended products or check stock, current price, and promotions for one or more active recommended products using trusted commerce data first.

**Blocked by:** 03 - Product Reference Resolution.

**Status:** ready-for-agent

- [x] "Compare them" compares the active recommendation set.
- [x] "Compare product 1 and product 3" compares only those selected products.
- [x] "Check stock product 2" checks stock for the resolved product.
- [x] "Check price product 3" checks current price for the resolved product.
- [x] "Any promotion for product 1?" checks active promotions for the resolved product.
- [x] The agent clearly states uncertainty when product data is missing, stale, or unavailable.
- [x] No read-only product fact action requires cart or checkout confirmation.
- [x] Agent evals verify compare, stock, price, promotion, and uncertainty behavior.

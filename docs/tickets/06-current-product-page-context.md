# 06 - Current Product Page Context

**What to build:** When the shopper is viewing a product detail page, the chat can use that current product as context for safe follow-up actions such as checking stock, checking price, checking promotions, opening details, or preparing an add-to-cart confirmation.

**Blocked by:** 03 - Product Reference Resolution.

**Status:** ready-for-agent

- [x] Product detail pages expose the current product context to the chat experience.
- [x] "This one" can resolve to the current product detail page when no stronger product reference exists.
- [x] Current page context does not override an explicit product number or product ID.
- [x] Cart mutations from current page context still require explicit confirmation.
- [x] Tests verify "this one" succeeds on a product detail page and clarifies when no current product context exists.

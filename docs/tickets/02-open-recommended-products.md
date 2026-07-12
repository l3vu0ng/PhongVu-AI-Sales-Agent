# 02 - Open Recommended Products

**What to build:** A shopper can ask the agent to open all recommended products or one specific recommended product, and the UI opens or presents safe product-detail navigation for the active recommendation set.

**Blocked by:** 01 - Active Recommendation Product Actions.

**Status:** ready-for-agent

- [x] "Open all products" resolves to the three active recommended products.
- [x] "Open product 2" resolves to only the second active recommended product.
- [x] The UI can open product detail pages from the agent action payload.
- [x] If browser tab opening is blocked, the UI still presents visible links or buttons for the products.
- [x] Product cards remain manually clickable.
- [x] Tests verify both open-all and open-single behavior from the shopper-visible flow.

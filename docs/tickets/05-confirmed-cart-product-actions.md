# 05 - Confirmed Cart Product Actions

**What to build:** A shopper can ask the agent to add or remove a resolved product from the cart, but the agent must prepare a confirmation action and never mutate cart state until the shopper explicitly confirms.

**Blocked by:** 03 - Product Reference Resolution.

**Status:** ready-for-agent

- [x] "Add product one to cart" resolves product 1 and returns an action confirmation instead of immediately mutating the cart.
- [x] Confirming the action adds the intended product to the cart.
- [x] "Remove product 2 from cart" returns an action confirmation before removal.
- [x] Confirming the removal removes only the intended product.
- [x] Ambiguous cart actions ask which product the shopper means.
- [x] All cart-changing actions are treated as write actions requiring explicit confirmation.
- [x] Tests verify add and remove cannot execute without confirmation.

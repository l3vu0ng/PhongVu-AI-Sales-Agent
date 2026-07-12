# 03 - Product Reference Resolution

**What to build:** The agent can understand natural follow-up references such as "product one", "mau 2", "this one", explicit product IDs, and ambiguous requests, using the active recommendation set before asking clarification.

**Blocked by:** 01 - Active Recommendation Product Actions.

**Status:** ready-for-agent

- [x] Product 1, product 2, and product 3 map to the active recommendation set in order.
- [x] Vietnamese and English ordinal references resolve to the intended product when possible.
- [x] Explicit product IDs still resolve directly.
- [x] Ambiguous requests such as "add this one" without usable context produce a short clarification question.
- [x] The resolver does not guess when multiple products are plausible.
- [x] Agent evals cover product number, ordinal phrase, explicit ID, and ambiguous reference cases.

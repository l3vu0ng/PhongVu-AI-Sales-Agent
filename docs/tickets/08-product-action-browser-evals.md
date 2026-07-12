# 08 - Product Action Browser Evals

**What to build:** Add browser-level evaluation coverage proving the real web app supports the product-action flow from chat recommendation through product opening, fact checks, confirmed cart actions, and checkout boundary enforcement.

**Blocked by:** 02 - Open Recommended Products; 04 - Compare And Check Product Facts; 05 - Confirmed Cart Product Actions; 07 - Checkout And Customer Data Boundary.

**Status:** ready-for-agent

- [x] Browser tests can launch the app and interact with the chat widget.
- [x] A test verifies recommendation results render three product cards and the next product-action prompt.
- [x] A test verifies open-all product actions expose or open the three product details.
- [x] A test verifies compare, stock, price, or promotion follow-up behavior from chat.
- [x] A test verifies cart mutation requires confirmation and succeeds only after confirmation.
- [x] A test verifies the agent does not fill shipping or payment form fields.
- [x] Browser evals are runnable from a documented package script.

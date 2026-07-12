# Agent Product Action Control PRD

## Problem Statement

The sales chatbot already recommends three products for a shopper request, but the next-step actions around those products are still too passive. After seeing recommendations, a shopper may naturally ask the agent to open the products, compare them, check stock, check current price, check promotions, or add one to cart. Today those follow-up actions are not expressed as a clear product-action control model, so the agent can lose context, require overly specific product IDs, or fail to distinguish safe read-only actions from database-changing actions.

The app also needs a hard checkout boundary. The agent may help the shopper decide and prepare cart actions, but shipping information, payment information, and checkout submission must remain customer-controlled. Anything that changes customer data, cart data, order data, or other database-backed customer state must not be silently edited by the agent.

## Solution

Add an agent product-action layer for the three recommended products. After the assistant returns the default three product recommendations, the chat UI should show a next-step prompt such as "Do you want to open all the products?" and expose structured actions for opening all three product detail pages, opening one product, comparing products, checking stock, checking current price, checking promotions, and adding/removing cart items with confirmation.

The agent should index the three recommended products as product 1, product 2, and product 3. Follow-up messages like "open all", "check product 2 stock", "compare them", "add product one", or "remove product 3" should resolve against the last recommendation set. If the shopper asks for an action without enough specificity, the agent should ask a short clarification question instead of guessing.

Read-only product actions may run directly. Database-changing actions require explicit customer confirmation. Checkout, shipping form completion, payment form completion, and order submission are out of agent control.

## User Stories

1. As a shopper, I want to see three recommended products, so that I can choose from a small focused list.
2. As a shopper, I want the agent to ask whether I want to open all recommended products, so that I can inspect details without manually clicking each card.
3. As a shopper, I want to say "open all products", so that the app opens product detail pages for product 1, product 2, and product 3.
4. As a shopper, I want to say "open product 2", so that I can inspect only the second recommendation.
5. As a shopper, I want product cards to remain clickable, so that manual browsing still works.
6. As a shopper, I want the agent to remember which three products it just recommended, so that I can refer to "product one" or "mau 2" naturally.
7. As a shopper, I want the agent to ask which product I mean when my request is ambiguous, so that it does not act on the wrong item.
8. As a shopper, I want to ask "compare them", so that the agent compares the current three recommendations.
9. As a shopper, I want to ask "compare product 1 and product 3", so that I can narrow down my choice.
10. As a shopper, I want to ask whether a product is in stock, so that I know whether it is still buyable.
11. As a shopper, I want to check stock for all three recommended products, so that I can avoid opening unavailable items.
12. As a shopper, I want to ask for the current price of product 2, so that I can verify the recommendation is still accurate.
13. As a shopper, I want to ask whether promotions apply to a product, so that I can evaluate the real purchase value.
14. As a shopper, I want price, stock, and promotion checks to use trusted internal commerce data first, so that the agent does not invent availability or discounts.
15. As a shopper, I want stale or uncertain product data to be called out clearly, so that I understand when staff confirmation may be needed.
16. As a shopper, I want to say "add product one to cart", so that the agent prepares the right cart action.
17. As a shopper, I want cart changes to ask for confirmation, so that the agent never changes my cart by accident.
18. As a shopper, I want to confirm an add-to-cart action with a clear button, so that the cart mutation is deliberate.
19. As a shopper, I want to remove an item from cart only after confirmation, so that accidental removal does not happen.
20. As a shopper, I want the agent to ask "which product?" when I say "add this one" without enough context, so that it does not guess.
21. As a shopper viewing a product detail page, I want the chat to understand that "this one" may mean the currently viewed product, so that follow-up actions feel natural.
22. As a shopper, I want the agent to guide checkout but not fill my shipping form, so that personal information stays under my control.
23. As a shopper, I want the agent to explain that I must enter shipping and payment details myself, so that the checkout boundary is clear.
24. As a developer, I want product actions represented as typed payloads, so that UI components can execute safe actions predictably.
25. As a developer, I want read-only actions separated from write actions, so that confirmation policy is easy to enforce.
26. As a developer, I want product action results included in debug traces, so that failures are diagnosable.
27. As a developer, I want browser-level tests for product actions, so that the chat behavior is verified in the actual web app.
28. As a developer, I want existing recommendation and cart behavior preserved, so that adding product actions does not regress the sales flow.
29. As a sales operator, I want the agent to avoid unsupported stock or price claims, so that shoppers do not receive misleading information.
30. As a sales operator, I want unclear or unavailable data to trigger a concise handoff or clarification, so that difficult cases do not become hallucinations.

## Implementation Decisions

- The default recommendation result remains three products.
- The three recommended products become the active recommendation set in session context.
- Products in the active recommendation set are indexed as product 1, product 2, and product 3.
- Follow-up product references should resolve from product number, Vietnamese ordinal phrases, explicit product ID, clicked product card context, or current product detail page context.
- If a product action cannot be resolved to a specific product or product set, the agent asks a short clarification question.
- The chat response should include follow-up product action suggestions after recommendations, including "open all products" as the primary next action.
- Product actions should be represented as structured payloads rather than free-form text instructions.
- Read-only product actions include opening product detail, comparing products, checking stock, checking current price, and checking promotions.
- Write actions include adding to cart, removing from cart, changing cart quantity, and any other operation that mutates customer or commerce state.
- Read-only product actions may run without confirmation.
- Write actions must require explicit customer confirmation before execution.
- The existing guarded tool execution model remains the enforcement point for confirmation-sensitive tools.
- Add-to-cart should continue to produce an action confirmation payload before mutation.
- Remove-from-cart should use the same confirmation pattern as add-to-cart.
- Checkout, shipping information, payment information, and final order submission remain customer-only.
- The agent may guide the shopper through checkout steps but must not fill personal information or submit payment/order forms.
- Product detail pages should expose enough client-side context for the chat to know which product the shopper is viewing.
- Opening all recommended products may use new browser tabs if the browser permits it; if blocked, the UI should fall back to visible links or buttons for each product.
- Stock, price, and promotion checks should use internal commerce tools first.
- If internal product data is stale, missing, or uncertain, the agent should clearly state uncertainty and avoid unsupported claims.
- External orchestration such as Tinyfish may be considered later for source-page verification, but it should not replace the internal product-action contract.
- The agent should not expose raw internal tool execution to the browser.
- Product action execution should be observable in debug traces, including selected product IDs, action type, confirmation requirement, and result status.

## Testing Decisions

- Tests should verify external behavior: shopper message in, assistant response and payloads out, rendered UI actions visible, and confirmed mutations reflected in cart state.
- Existing agent runtime evals should be expanded with product-action follow-up cases.
- Existing tool registry and guarded executor tests should cover the confirmation boundary for write actions.
- Chat API route tests should verify product-action payloads are returned without exposing debug traces by default.
- Chat widget component tests should verify recommendation follow-up buttons render under product cards.
- Chat widget component tests should verify "open all products" creates safe open actions for the active three products.
- Agent eval cases should cover "open all", "open product 2", "compare them", "check stock product 1", "check price product 3", "promotion for product 2", "add product one", and ambiguous "add this one".
- Cart mutation tests should verify add/remove actions do not execute without explicit confirmation.
- Browser-level Playwright tests should be added after Playwright configuration to verify the full chat-to-product-action flow in the running app.
- Playwright should test that the agent can recommend products, show next-step actions, open product detail pages, compare products, and require confirmation for cart mutation.
- Checkout tests should verify the agent does not fill shipping or payment forms.
- Regression tests should ensure existing recommendation, image search, clarification, and cart confirmation flows continue to pass.

## Out of Scope

- The agent will not fill customer shipping information.
- The agent will not fill payment information.
- The agent will not submit checkout or place an order for the customer.
- The agent will not directly edit customer database records.
- The agent will not expose a public raw tool execution endpoint.
- Full Tinyfish production orchestration is out of scope for this PRD, except as a future option for external source-page verification.
- Automated purchasing or payment authorization is out of scope.
- Admin inventory editing, product data editing, and promotion editing are out of scope.

## Further Notes

- This feature should preserve the existing recommendation-first shopping flow while making the next actions feel natural.
- The safest mental model is: the agent can help inspect, compare, and prepare; the customer confirms mutations and personally completes checkout.
- The highest-value first slice is recommendation follow-up actions for the active three products, followed by confirmed add-to-cart and remove-from-cart.
- The main implementation risk is over-broad "agent controls the UI" behavior. The preferred design is typed product actions with clear confirmation policy.

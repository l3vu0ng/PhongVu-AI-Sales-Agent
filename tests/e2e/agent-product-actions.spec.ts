import { expect, test } from "@playwright/test";

test("chat renders recommendation product actions and opens products", async ({
  context,
  page,
}) => {
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        message: "Top matches for you.",
        payloads: [
          {
            type: "product_cards",
            products: [
              {
                product: {
                  id: "p1",
                  name: "Laptop One",
                  priceOriginal: 21_000_000,
                },
                reasonCodes: ["use_case_fit"],
              },
              {
                product: {
                  id: "p2",
                  name: "Laptop Two",
                  priceOriginal: 22_000_000,
                },
                reasonCodes: ["budget_fit"],
              },
              {
                product: {
                  id: "p3",
                  name: "Laptop Three",
                  priceOriginal: 23_000_000,
                },
                reasonCodes: ["availability_fit"],
              },
            ],
          },
          {
            type: "product_actions",
            question: "Do you want to open all the products?",
            products: [
              { index: 1, productId: "p1", label: "Laptop One" },
              { index: 2, productId: "p2", label: "Laptop Two" },
              { index: 3, productId: "p3", label: "Laptop Three" },
            ],
            actions: ["open_all_products", "open_product_detail"],
          },
        ],
      }),
    });
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open AI assistant" }).click();
  await page
    .getByPlaceholder("Ask anything or upload a product image...")
    .fill("need a laptop");
  await page.keyboard.press("Enter");

  await expect(
    page.getByText("Do you want to open all the products?"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open all products" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Laptop Two", exact: true }),
  ).toHaveAttribute("href", "/products/p2");

  const popupPromise = context.waitForEvent("page");
  await page.getByRole("button", { name: "Open all products" }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(/\/products\/p[123]$/);
});

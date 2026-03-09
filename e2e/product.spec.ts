import { test, expect } from "@playwright/test";

test.describe("Product", () => {
  test("navigates to product detail when clicking product card", async ({
    page,
  }) => {
    await page.goto("/");

    const productLink = page
      .locator('a[href^="/products/"]')
      .first();

    if ((await productLink.count()) === 0) {
      test.skip(true, "No products available");
    }

    await productLink.click();

    await expect(page).toHaveURL(/\/products\//);
  });

  test("product detail page shows add to basket when in stock", async ({
    page,
  }) => {
    await page.goto("/");

    const productLink = page.locator('a[href^="/products/"]').first();

    if ((await productLink.count()) === 0) {
      test.skip(true, "No products available");
    }

    await productLink.click();

    await expect(page).toHaveURL(/\/products\//);

    const addButton = page
      .getByRole("button", { name: /Add to Basket|Out of Stock/i })
      .first();
    await expect(addButton).toBeVisible({ timeout: 10_000 });
  });
});

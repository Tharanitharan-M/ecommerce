import { test, expect } from "@playwright/test";

test.describe("Cart", () => {
  test("opens cart sheet when cart button is clicked", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: /Open cart/i }).click();

    await expect(
      page.getByRole("dialog").getByText(/Shopping Cart/i)
    ).toBeVisible();
  });

  test("shows empty cart state when no items", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: /Open cart/i }).click();

    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await expect(page.getByText("Add some items to get started")).toBeVisible();
  });

  test("adds product to cart and shows it in cart sheet", async ({ page }) => {
    await page.goto("/");

    const addToBasketButton = page
      .getByRole("button", { name: /Add to Basket/i })
      .first();

    if ((await addToBasketButton.count()) === 0) {
      test.skip(true, "No products with stock available to add");
    }

    await addToBasketButton.click();

    await page.getByRole("button", { name: /Open cart/i }).click();

    await expect(
      page.getByRole("dialog").getByText(/Shopping Cart \(\d+\)/i)
    ).toBeVisible();
    await expect(page.getByText("Your cart is empty")).not.toBeVisible();
  });
});

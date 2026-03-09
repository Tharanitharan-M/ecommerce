import { test, expect } from "@playwright/test";

test.describe("Checkout", () => {
  test("redirects away from checkout when unauthenticated", async ({
    page,
  }) => {
    await page.goto("/checkout");

    await expect(page).not.toHaveURL(/\/checkout$/, { timeout: 15_000 });
  });
});

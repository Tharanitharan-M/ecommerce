import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
  test("loads and displays store branding", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("link", { name: /The Furniture Store/i })
    ).toBeVisible();
  });

  test("shows shop heading", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Shop/i })
    ).toBeVisible();
  });

  test("has cart button in header", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("button", { name: /Open cart/i })
    ).toBeVisible();
  });

  test("shows product section with results count", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByText(/\d+ product(s)? found/i)
    ).toBeVisible({ timeout: 10_000 });
  });
});

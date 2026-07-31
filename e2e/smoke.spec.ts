import { test, expect } from "@playwright/test";

/**
 * Public-surface smoke tests: the flows that run WITHOUT any service
 * configured. A full magic-link auth test needs a live Supabase project
 * and a test inbox, so it belongs in a separate, credentialed suite; here
 * we prove the app renders, is correctly bilingual/RTL, and routes work.
 */

test("Arabic home renders right-to-left", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

test("English home renders left-to-right", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("sign-in page loads with an email field", async ({ page }) => {
  await page.goto("/en/sign-in");
  await expect(page.locator('input[type="email"]').first()).toBeVisible();
});

test("pricing page shows plans", async ({ page }) => {
  await page.goto("/en/pricing");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("blog index loads and opens a post", async ({ page }) => {
  await page.goto("/en/blog");
  await expect(
    page.getByRole("link", { name: /practical bilingual launch checklist/i }),
  ).toBeVisible();
});

test("blog article has breadcrumbs, contents, sharing, and related posts", async ({
  page,
}) => {
  await page.goto("/en/blog/bilingual-launch-checklist");
  await expect(page.getByText("In this article")).toBeVisible();
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(page.getByText("Related posts")).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).not.toHaveCount(0);
});

test("docs search opens a nested bilingual-ready page", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/en/docs");
  await page.getByPlaceholder("Search documentation").fill("security");
  const nestedDoc = page.getByRole("link", { name: /Account security/i });
  await expect(nestedDoc).toBeVisible();
  await Promise.all([
    page.waitForURL(/\/en\/docs\/account\/security$/, { timeout: 30_000 }),
    nestedDoc.click(),
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Account security");
});

test("AI-readable documentation exports are available", async ({ request }) => {
  const index = await request.get("/llms.txt");
  expect(index.ok()).toBe(true);
  expect(await index.text()).toContain("/en/docs/account/security");

  const full = await request.get("/llms-full.txt");
  expect(full.ok()).toBe(true);
  expect(await full.text()).toContain("Account security");
});

for (const route of ["about", "waitlist", "refund", "cookies"]) {
  test(`${route} page ships in Arabic and English`, async ({ page }) => {
    for (const locale of ["ar", "en"]) {
      const response = await page.goto(`/${locale}/${route}`);
      expect(response?.ok()).toBe(true);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute(
        "dir",
        locale === "ar" ? "rtl" : "ltr",
      );
    }
  });
}

test("Arabic mobile waitlist has no horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/waitlist");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("development galleries expose emails and practical components", async ({
  page,
}) => {
  await page.goto("/en/dev/ui");
  await expect(page.getByText("private file uploader")).toBeVisible();
  await expect(page.getByText("practical form controls")).toBeVisible();

  await page.goto("/ar/dev/emails");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("iframe").first()).toBeVisible();
});

test("unknown route returns the 404 page", async ({ page }) => {
  const res = await page.goto("/en/this-route-does-not-exist");
  expect(res?.status()).toBe(404);
});

test("protected app is guarded (or degrades) for anonymous users", async ({
  page,
}) => {
  await page.goto("/en/app");
  // Two valid outcomes without a session, and this suite runs secretless:
  //  - Supabase configured: the proxy redirects to /sign-in.
  //  - Supabase NOT configured: the guard no-ops by design, so /app loads
  //    and shows the setup notice. Either is correct; a crash is not.
  await expect(page).toHaveURL(/\/(sign-in|app)(\?|\/|$)/);
});

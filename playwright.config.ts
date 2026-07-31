import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${port}`;

/**
 * End-to-end smoke tests. Kept SEPARATE from `pnpm verify` (which stays
 * fast and dependency-light); run with `pnpm test:e2e`. Playwright starts
 * the dev server itself and tests the public surface, so no secrets are
 * needed. First run: `pnpm exec playwright install chromium`.
 */
export default defineConfig({
  testDir: "./e2e",
  // Next's Windows dev cache can corrupt when several cold routes compile at
  // once. Sequential browser checks are slower but deterministic.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: baseURL,
    // Never attach to an unrelated project that happens to own port 3000.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

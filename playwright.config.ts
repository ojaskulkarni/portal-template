import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E for the portal sites that consume @ojaskulkarni/portal-ui.
 *
 * These tests run against the DEPLOYED sites (not a dev server), so they
 * verify what visitors actually get — the same check that caught the
 * missing Ask button on ojas.here on 2026-11-28.
 *
 * Run headed (watch the browser drive itself):
 *   npm run test:e2e:headed
 * Run headless (CI mode):
 *   npm run test:e2e
 *
 * PayLedger sits behind a login. Its test only runs when credentials are
 * provided through environment variables (never commit them):
 *   PORTAL_LEDGER_USER=... PORTAL_LEDGER_PASS=... npm run test:e2e
 * Site URLs can be overridden the same way (RV_URL, PROFILE_URL,
 * LEDGER_URL) to point at staging or localhost builds.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
});

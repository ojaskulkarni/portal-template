import { test, expect, type Page } from '@playwright/test';

/**
 * Ask panel E2E — runs against the live deployed portals.
 * Selectors come from the library's AskPanel markup (portal-template
 * src/components/AskPanel.tsx), so one suite covers every portal that
 * ships the panel: React (RV, PayLedger) and Angular (profile) alike,
 * because Playwright drives the browser, not the framework.
 */
const SITES = {
  rv: process.env.RV_URL ?? 'https://weekendrvgetaway.com',
  profile: process.env.PROFILE_URL ?? 'https://kulkarni.here',
  payledger: process.env.LEDGER_URL ?? 'https://ojas.here',
};

const fab = (page: Page) => page.getByRole('button', { name: 'Open Ask panel' });
const panel = (page: Page) => page.locator('section.portal-ask-panel');

async function openPanel(page: Page) {
  await expect(fab(page)).toBeVisible();
  await fab(page).click();
  await expect(panel(page)).toBeVisible();
}

for (const [name, url] of Object.entries({ rv: SITES.rv, profile: SITES.profile })) {
  test.describe(`Ask panel — ${name} (${url})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
    });

    test('floating Ask button is present and opens the panel', async ({ page }) => {
      await openPanel(page);
      await expect(page.getByLabel('Your question')).toBeVisible();
    });

    test('header buttons work: size cycle, Reset, Close', async ({ page }) => {
      await openPanel(page);
      // Size toggle cycles normal -> max -> compact -> normal. This is the
      // regression test for the 2026-11-28 bug where the drag handler
      // swallowed header-button clicks.
      await page.getByRole('button', { name: 'Maximize panel' }).click();
      await expect(page.getByRole('button', { name: 'Compact panel' })).toBeVisible();
      await page.getByRole('button', { name: 'Compact panel' }).click();
      await expect(page.getByRole('button', { name: 'Normal panel size' })).toBeVisible();
      await page.getByRole('button', { name: 'Normal panel size' }).click();
      await expect(page.getByRole('button', { name: 'Maximize panel' })).toBeVisible();
      // Reset is clickable and keeps the panel open.
      await page.getByRole('button', { name: 'Reset' }).click();
      await expect(panel(page)).toBeVisible();
      // Close returns to the floating button.
      await page.getByRole('button', { name: 'Close Ask panel' }).click();
      await expect(panel(page)).toBeHidden();
      await expect(fab(page)).toBeVisible();
    });

    test('panel drags by its header', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name.includes('mobile'), 'mouse drag is desktop-only; mobile uses touch drag');
      await openPanel(page);
      const before = await panel(page).boundingBox();
      expect(before).not.toBeNull();
      const header = panel(page).locator('header');
      const hb = await header.boundingBox();
      expect(hb).not.toBeNull();
      // Press on the title text (not a button), move, release.
      await page.mouse.move(hb!.x + 30, hb!.y + hb!.height / 2);
      await page.mouse.down();
      await page.mouse.move(hb!.x - 40, hb!.y - 30, { steps: 10 });
      await page.mouse.up();
      const after = await panel(page).boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs(after!.x - before!.x) + Math.abs(after!.y - before!.y)).toBeGreaterThan(10);
    });

    test('asking a question renders an answer in the panel', async ({ page }) => {
      await openPanel(page);
      await page.getByLabel('Your question').fill('What can you help me with?');
      await panel(page).locator('form button[type="submit"]').click();
      await expect(panel(page).locator('.portal-ask-answer').first()).toBeVisible({ timeout: 30_000 });
    });
  });
}

test.describe(`Ask panel — payledger (${SITES.payledger}, behind login)`, () => {
  const user = process.env.PORTAL_LEDGER_USER;
  const pass = process.env.PORTAL_LEDGER_PASS;
  test.skip(!user || !pass, 'PORTAL_LEDGER_USER / PORTAL_LEDGER_PASS not set — skipping login-gated site');

  test('Ask button appears after login and panel opens', async ({ page }) => {
    await page.goto(SITES.payledger, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type="password"]').fill(pass!);
    await page.locator('input[type="text"], input:not([type])').first().fill(user!);
    await page.locator('input[type="password"]').press('Enter');
    await openPanel(page);
    await page.getByRole('button', { name: 'Close Ask panel' }).click();
    await expect(fab(page)).toBeVisible();
  });
});

import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * Ask panel E2E — runs against the live deployed portals.
 *
 * Two implementations of the same panel spec exist, so the suite carries
 * one adapter per implementation (selectors verified against each code
 * base on 2026-11-28):
 *  - React library (@ojaskulkarni/portal-ui): weekendrvgetaway.com and
 *    ojas.here (PayLedger). FAB aria-label "Open Ask panel", panel is
 *    section.portal-ask-panel, size button cycles aria-labels.
 *  - Angular (OjasProfile's own implementation): kulkarni.here. FAB
 *    aria-label "Open the Ask chat", panel is .chat-panel (role=dialog),
 *    size button cycles title attributes, states are .max/.compact
 *    classes on the panel.
 * The first run (2026-11-28) passed all 7 RV tests and failed all 7
 * profile tests on the FAB label alone — the adapters below are the fix.
 */
const SITES = {
  rv: process.env.RV_URL ?? 'https://weekendrvgetaway.com',
  profile: process.env.PROFILE_URL ?? 'https://kulkarni.here',
  payledger: process.env.LEDGER_URL ?? 'https://ojas.here',
};

interface PanelAdapter {
  fab: (page: Page) => Locator;
  panel: (page: Page) => Locator;
  openAndCheck: (page: Page) => Promise<void>;
  sizeCycle: (page: Page) => Promise<void>;
  reset: (page: Page) => Locator;
  close: (page: Page) => Locator;
  input: (page: Page) => Locator;
  submit: (page: Page) => Locator;
  dragHandle: (page: Page) => Locator;
  askAndExpectAnswer: (page: Page, question: string) => Promise<void>;
}

const reactPanel: PanelAdapter = {
  fab: page => page.getByRole('button', { name: 'Open Ask panel' }),
  panel: page => page.locator('section.portal-ask-panel'),
  openAndCheck: async page => {
    await expect(reactPanel.input(page)).toBeVisible();
  },
  sizeCycle: async page => {
    const p = reactPanel.panel(page);
    await p.getByRole('button', { name: 'Maximize panel' }).click();
    await expect(p.getByRole('button', { name: 'Compact panel' })).toBeVisible();
    await p.getByRole('button', { name: 'Compact panel' }).click();
    await expect(p.getByRole('button', { name: 'Normal panel size' })).toBeVisible();
    await p.getByRole('button', { name: 'Normal panel size' }).click();
    await expect(p.getByRole('button', { name: 'Maximize panel' })).toBeVisible();
  },
  reset: page => reactPanel.panel(page).getByRole('button', { name: 'Reset' }),
  close: page => page.getByRole('button', { name: 'Close Ask panel' }),
  input: page => page.getByLabel('Your question'),
  submit: page => reactPanel.panel(page).locator('form button[type="submit"]'),
  dragHandle: page => reactPanel.panel(page).locator('header'),
  askAndExpectAnswer: async (page, question) => {
    await reactPanel.input(page).fill(question);
    await reactPanel.submit(page).click();
    await expect(reactPanel.panel(page).locator('.portal-ask-answer').first())
      .toBeVisible({ timeout: 30_000 });
  },
};

const angularPanel: PanelAdapter = {
  // Class locator, not the aria-label: the page ALSO has an in-page
  // "💬 Open the Ask chat" button (ask-open-btn), so the role+name
  // locator matches 2 elements and Playwright strict mode fails.
  fab: page => page.locator('button.chat-fab'),
  panel: page => page.locator('.chat-panel'),
  openAndCheck: async page => {
    await expect(angularPanel.input(page)).toBeVisible();
  },
  sizeCycle: async page => {
    const p = angularPanel.panel(page);
    // Size button is icon-only; its title cycles Full screen -> Compact
    // size -> Normal size, and the panel carries .max / .compact classes.
    await p.locator('button[title="Full screen"]').click();
    await expect(p).toHaveClass(/max/);
    await p.locator('button[title="Compact size"]').click();
    await expect(p).toHaveClass(/compact/);
    await p.locator('button[title="Normal size"]').click();
    await expect(p).not.toHaveClass(/max|compact/);
    await expect(p.locator('button[title="Full screen"]')).toBeVisible();
  },
  reset: page => angularPanel.panel(page).getByRole('button', { name: /Reset/ }),
  close: page => angularPanel.panel(page).locator('button.chat-close'),
  input: page => page.getByLabel('Ask a question'),
  submit: page => angularPanel.panel(page).locator('form.ask-form button[type="submit"]'),
  dragHandle: page => angularPanel.panel(page).locator('.chat-head'),
  askAndExpectAnswer: async (page, question) => {
    const bots = angularPanel.panel(page).locator('.chat-log .msg.bot');
    const before = await bots.count();
    await angularPanel.input(page).fill(question);
    await angularPanel.submit(page).click();
    await expect(bots).toHaveCount(before + 1, { timeout: 15_000 });
  },
};

async function openPanel(page: Page, a: PanelAdapter) {
  await expect(a.fab(page)).toBeVisible();
  await a.fab(page).click();
  await expect(a.panel(page)).toBeVisible();
  await a.openAndCheck(page);
}

function panelSuite(name: string, url: string, a: PanelAdapter, question: string) {
  test.describe(`Ask panel — ${name} (${url})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
    });

    test('floating Ask button is present and opens the panel', async ({ page }) => {
      await openPanel(page, a);
    });

    test('header buttons work: size cycle, Reset, Close', async ({ page }) => {
      await openPanel(page, a);
      // Regression test for the 2026-11-28 bug where the drag handler
      // swallowed header-button clicks.
      await a.sizeCycle(page);
      await a.reset(page).click();
      await expect(a.panel(page)).toBeVisible();
      await a.close(page).click();
      await expect(a.panel(page)).toBeHidden();
      await expect(a.fab(page)).toBeVisible();
    });

    test('panel drags by its header', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name.includes('mobile'), 'mouse drag is desktop-only; mobile uses touch drag');
      await openPanel(page, a);
      const before = await a.panel(page).boundingBox();
      expect(before).not.toBeNull();
      const hb = await a.dragHandle(page).boundingBox();
      expect(hb).not.toBeNull();
      // Press on the title area (not a button), move well past the drag
      // threshold, release. Then POLL the position: the panel re-renders
      // on state change, and reading the box once, immediately, raced
      // the render in one run (0px moved) — polling makes it stable.
      await page.mouse.move(hb!.x + 30, hb!.y + hb!.height / 2);
      await page.mouse.down();
      await page.mouse.move(hb!.x - 110, hb!.y - 70, { steps: 12 });
      await page.mouse.up();
      await expect.poll(async () => {
        const after = await a.panel(page).boundingBox();
        return after ? Math.abs(after.x - before!.x) + Math.abs(after.y - before!.y) : 0;
      }, { timeout: 5_000 }).toBeGreaterThan(10);
    });

    test('asking a question renders an answer in the panel', async ({ page }) => {
      await openPanel(page, a);
      await a.askAndExpectAnswer(page, question);
    });
  });
}

panelSuite('rv', SITES.rv, reactPanel, 'What can you help me with?');
panelSuite('profile', SITES.profile, angularPanel, 'Where did you work in Charlotte?');

test.describe(`Ask panel — payledger (${SITES.payledger}, behind login)`, () => {
  const user = process.env.PORTAL_LEDGER_USER;
  const pass = process.env.PORTAL_LEDGER_PASS;
  test.skip(!user || !pass, 'PORTAL_LEDGER_USER / PORTAL_LEDGER_PASS not set — skipping login-gated site');

  test('Ask button appears after login and panel opens', async ({ page }) => {
    await page.goto(SITES.payledger, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type="password"]').fill(pass!);
    await page.locator('input[type="text"], input:not([type])').first().fill(user!);
    await page.locator('input[type="password"]').press('Enter');
    await openPanel(page, reactPanel);
    await reactPanel.close(page).click();
    await expect(reactPanel.fab(page)).toBeVisible();
  });
});

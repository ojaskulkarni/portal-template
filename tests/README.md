# Portal tests

Two layers, both generated 2026-11-28 for the deployed portal code.

## 1. Component tests + coverage (Vitest)

Tests the library components directly (`src/components/__tests__/`):
AskPanel open/ask/link rendering, the header size cycle, Reset/Close,
the drag-handler regression (header buttons must stay clickable), and
ExportToolbar's Copy / Export menu / Speak behavior.

```
npm install
npm test              # single run
npm run test:coverage # v8 coverage report (text + coverage/index.html)
```

## 2. E2E tests (Playwright) — browser on or off

`tests/e2e/ask-panel.spec.ts` drives a real Chromium against the three
DEPLOYED portals — weekendrvgetaway.com and kulkarni.here in the open,
ojas.here behind its login. One suite covers React and Angular portals
alike because Playwright works at the browser level.

```
npm install
npx playwright install chromium   # one time: downloads the browser
npm run test:e2e:headed           # browser ON — watch it click/drag/type
npm run test:e2e                  # headless (CI mode)
```

PayLedger credentials come from the environment, never from code:

```
PORTAL_LEDGER_USER=... PORTAL_LEDGER_PASS=... npm run test:e2e
```

Without them the PayLedger test skips itself. Site URLs can be
redirected with RV_URL / PROFILE_URL / LEDGER_URL (e.g. a localhost
build). Projects: desktop-chromium and mobile-chromium (Pixel 7); the
mouse-drag test is desktop-only.

Suggested CI gate: run `npm test`, `npm run test:coverage` and
`npm run test:e2e` on every push to portal-template, and the E2E suite
after each portal deploy — a missing Ask button or a dead header button
then fails the run instead of reaching a visitor.

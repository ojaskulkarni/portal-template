# Portal Template — Ojas's reusable portal pattern

Created 2026-11-28 at Ojas's direction: every new portal should start from this
template so the interface, charts, Ask panel, and export/card layouts are the
same across sites — Ojas Profile (kulkarni.here), PayLedger (ojas.here), and
Weekend RV Getaway (weekendrvgetaway.com).

## Stack choice — React (canonical)

- **React + TypeScript + Vite** is the canonical template stack.
  Reason: 2 of the 3 live portals already use it (PayLedger, TripAgentWeb),
  it copies fastest, and Recharts / Bootstrap work identically.
- Angular remains a supported variant: the card drag/resize rules come from
  the Angular OjasProfile pattern (`~/workspace/custom-skills/angular_app_pattern/SKILL.md`)
  and are restated framework-neutral in `TEMPLATE_SPEC.md` §3–§4, so an
  Angular portal follows the same rules with CDK DragDrop.
- Backend: Node/Express + PostgreSQL (same DB, separate schema per portal),
  or .NET API where the portal already has one (TripAgentApi pattern).
- Hosting: Azure — Linux Basic B1 plan `plan-linux-b1` for Web Apps,
  Free Static Web App for static front ends. Custom domains at Porkbun,
  Azure managed certificates (see `~/workspace/azure-migration-summary-2026-11-28.md`).

## What every portal gets (do not re-decide per portal)

1. **Layout** — Bootstrap 5 card layout, pale banner, muted steel-blue accents,
   light accounting look (PayLedger theme). Cards for every content unit.
2. **Ask panel** — floating orange 💬 button bottom-right, no chat window on
   load; panel opens bottom-right, draggable by title bar, maximize/restore,
   bright-red close ✕, Reset in header; stays open until closed; answers ONLY
   in the panel; short scoped answers; mic with ~6s silence timeout;
   speaker toggle reads the answer only; context kept inside the panel;
   "show as table" by asking, not a per-answer button.
3. **Per-answer toolbar** — Copy (one standard button), Export (ONE button:
   Excel / CSV / Word-full), Speak. No like/dislike. No Export on
   internet-only answers. Context chips that jump to the matching card stay.
4. **Charts** — separate Charts tab, Recharts only (free, no Telerik license),
   charted BY the portal's natural period (pay cycle, trip, month);
   clicking a chart navigates to the matching grid/card; totals ignore
   nulls via safe `num()` coercion but include null-key entries.
5. **Cards** — drag by the whole card, visible ⠿ box handle as cue only,
   slot-preserving reorder under filters, width resize via ↘ grip +
   right-edge strip (260–760px, compact variant <330px), touch drag starts
   after ~300ms press-and-hold so swipes scroll.
6. **Data** — everything derived from one typed data source / API; never
   hand-maintain a second copy of derived lists. Public endpoints separate
   from login-gated endpoints. Login env vars use UNDERSCORES
   (`LEDGER_USER` style naming per portal, e.g. `PORTAL_USER`/`PORTAL_PASS`).
7. **Exports** — where a portal offers export, it is per-answer / per-view
   via the single Export button above. (PayLedger grid itself has NO export
   buttons — that was his Nov 26, 2026 direction and stays portal-specific.)

Full rules: `TEMPLATE_SPEC.md`. Starter code: `src/`.

## Using it for a new portal

1. Copy this folder, rename, set `VITE_PORTAL_NAME` / flavor in `.env`.
2. Replace `src/lib/sample-data.ts` with the portal's typed data / API source.
3. Keep AskPanel, ChartPanel, ExportToolbar, DraggableCard unchanged unless
   the template itself is being improved — improvements go back here first,
   then out to the portals.
4. Deploy per the Azure migration summary; add the domain at Porkbun.

## Distribution model — library, NOT a hosted runtime (decided 2026-11-28)

The template is maintained in ONE place as a **versioned library**, not as a
hosted service the portals call at runtime:

- One GitHub repo holds the source: components (AskPanel, DraggableCard,
  ChartPanel, ExportToolbar), theme CSS, spec, and the starter template.
- Published as a package to GitHub Packages:
  `@ojaskulkarni/portal-ui` (React). Each portal adds it as a dependency and
  **pins a version** (e.g. 1.0.0); a portal upgrades deliberately by bumping
  the version and redeploying — it never changes under a live site overnight.
- Why not hosted on Azure as a shared runtime: a runtime dependency means one
  outage or one bad push breaks all three portals at once, and the portals
  have different auth (PayLedger is login-gated, the other two are public).
  Build-time library = one place to maintain, zero runtime coupling.
- The ONLY Azure hosting for the template itself is an optional **preview**:
  a Free-tier Static Web App demo/storybook built from the same repo, purely
  so changes can be looked at before a version is published. No portal
  depends on it at runtime. Cost $0, same pattern as OjasProfile's Static
  Web App.

Flow for a fix/improvement: edit here → bump version → publish package →
bump the version in each portal (profile, PayLedger, RV) → each deploys
through its existing Azure pipeline.

## GitHub

Target repo (his account, PUBLIC — his choice 2026-11-28; his other repos are private):
`github.com/ojaskulkarni/portal-template` — create it in VS Code Publish
from the MacBook Pro copy at `/Users/ojas/Projects/portal-template`,
exactly like OjasProfile was published. Dev's VM is not signed in to GitHub
(`gh auth status`: not logged in), so the push is his VS Code step;
Dev prepares and verifies everything before that.

## Publishing the library (@ojaskulkarni/portal-ui)

The components ship as a versioned npm package on **GitHub Packages** —
portals never copy source files.

Build locally (produces `dist/portal-ui.js`, `dist/portal-ui.css` and
type declarations under `dist/components/`):

    npm run build:lib

Publish: create a GitHub **Release** tagged `v<version>` (matching
`package.json`), or run the "Publish portal-ui package" workflow manually
from the Actions tab. The workflow builds and publishes with the repo's
own `GITHUB_TOKEN`.

Consuming portal — one-time `.npmrc` in the portal repo (GitHub Packages
requires auth even for public packages; use a PAT with `read:packages`
locally, or the workflow token in CI):

    @ojaskulkarni:registry=https://npm.pkg.github.com

Then:

    npm install @ojaskulkarni/portal-ui@1.0.0

    import { AskPanel } from '@ojaskulkarni/portal-ui';
    import '@ojaskulkarni/portal-ui/style.css';

Upgrading a portal = bump the version in its `package.json`, reinstall,
redeploy. The vendored copies in TripAgentWeb (`src/portal-ui/`) predate
the package and are replaced by this dependency as each portal migrates.

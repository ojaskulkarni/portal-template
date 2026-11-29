# Portal Template Spec v1 — 2026-11-28

Framework-neutral rules merged from the three live portals. React wording is
canonical; Angular equivalents in brackets.

## 1. Stack
React 18+ / TypeScript / Vite [Angular 22 standalone + signals], Bootstrap 5.3
first in styles, one global stylesheet, CSS variables for theme
(--accent, --accent-2, --accent-soft, --bg, --line, --surface-soft).
Backend API behind a small data-source interface (ApiSource pattern from
PayLedger) so hosting moves by changing only DATABASE_URL / API base.

## 2. Page structure
Banner/hero → filter bar (derived chips only) → card sections → Charts tab
(separate tab, not mixed into the grid) → footer. Appearance/theme controls
below the footer, never at the top. No instruction prose — affordances are
shown, not explained.

## 3. Cards and drag (settled rules, do not deviate)
- Everything drags in every view and under any filter; never gate drag by mode.
- Drag by the whole card; ⠿ handle is a bordered box cue only.
- Slot-preserving reorder under filters: visible items swap only among their
  own slots; hidden items never move.
- Touch: drag starts after ~300ms press-and-hold; mouse drag instant.
- No transform animations with fill forwards/both on draggables; no
  transition: transform on draggables; user-select: none on draggables;
  links inside cards draggable=false.

## 4. Resize
Width resize via ↘ corner grip AND right-edge strip, same pointer-capture
handler, preventDefault + stopPropagation so resize never starts a drag.
Clamp 260–760px, default 340px, compact variant below 330px. Main card order
and widths persist (localStorage); secondary groups are in-page only.

## 5. Ask panel (finalized on Ojas Profile, Nov 28, 2026 — verified live)
- No chat window on page load. Orange 💬 floating button, bottom-right.
- Example prompts stay ON THE PAGE; clicking one runs it in the panel.
- Panel: bottom-right, draggable by title bar, maximize/restore, bright-red
  close ✕, Reset in header, stays open until closed.
- Answers only in the panel, never mixed into page content. Short, scoped —
  only what was asked. Follow-ups keep panel context. Tables by asking.
- Voice in: live interim transcription, ~6s silence timeout, new prompt stops
  current speech. Voice out: speaker toggle reads answer text only, click
  again to stop. No separate pause button. Text input only — no file/image input.
- Sources in order: portal data → encyclopedia/prompt DB tables (editable in
  DBeaver, left empty until filled) → wider internet with guardrails.
- Per-answer toolbar: Copy | Export (Excel/CSV/Word-full) | Speak.
  No like/dislike, no per-answer table button, no Export on internet-only
  answers. Context chips jumping to the matching card are kept.
- Private portals (PayLedger pattern): same panel behind login, plus
  audited update actions (mark-paid style endpoints, locked rows refuse 409).

## 6. Charts
Recharts only (free). Separate Charts tab. Charted by the portal's period.
Clicking a chart segment navigates to the matching grid/card. Totals use
safe num() coercion (null → 0) and include null-key entries.

## 7. API shape (minimum)
GET /api/health → {ok, db}
GET /api/<entity> · GET /api/summary · GET /api/dev/snapshot (login-gated)
POST /api/actions/<verb> (login-gated, refuses locked/duplicate)
GET /api/stats · POST /api/visit (public counters, counts not shown on page)

## 8. API (when a portal needs one — his approval, 2026-11-28)
Follow the PayLedger pattern exactly: Node/Express + PostgreSQL, deployed as
its own Web App on the existing Azure Linux B1 plan (plan-linux-b1, resource
group tripagent-rg) — an additional app on the same plan adds no plan cost.
One schema per portal in the shared database; DATABASE_URL via the External
URL + SSL; env vars with UNDERSCORES (PORTAL_USER / PORTAL_PASS pattern).
Endpoints per §7; public counters separate from login-gated data/actions;
locked rows refuse with 409. Starter: `server/index.js` in this template.
The UI library itself stays build-time — the API is for data/actions only,
never for serving the shared components at runtime.

## 9. Migration plan for the three live portals (Dev's recommendation, APPROVED by Ojas 2026-11-28)
- Angular loading route (his question, 2026-11-28): the React components are
  ALSO wrapped as Web Components (Custom Elements) in
  src/web-components/register.ts. An Angular host loads one bundle and uses
  tags like <portal-ask-panel> with CUSTOM_ELEMENTS_SCHEMA; function props
  are set as element properties, results come back as CustomEvents. So the
  profile CAN load the library directly — no rewrite, no iframe. If the
  wrapper proves awkward in practice, the fallback stays the Angular
  implementation of this same spec.
- Do NOT host the portal template as an API. The template is code (library);
  an API is a data service. The shared backend already exists — the PayLedger
  API on Azure already serves the profile and rv schemas. A fourth
  "template API" would duplicate it.
- Do NOT refactor all three live sites at once, and not tonight: all three
  were just migrated to Azure and verified on 2026-11-28, and the library is
  still starter stubs, not finished components.
- Sequence: (1) extract the real, verified Ask panel code from kulkarni.here
  into the library and publish v1.0; (2) adopt in Weekend RV Getaway first
  (public, no login — lowest risk, and its panel port was already planned);
  (3) adopt in PayLedger behind login, with its audited action endpoints;
  (4) Ojas Profile stays Angular — it follows the same spec, theme CSS, and
  API contract via the angular_app_pattern implementation rather than
  consuming React components. A React rewrite of the profile is NOT planned.
- Each adoption is a pinned version bump + redeploy through the existing
  Azure pipeline, verified live before the next portal is touched.

## 10. Hosting checklist
Azure B1 Linux plan or Free Static Web App → Porkbun DNS (apex asuid TXT +
A 20.49.104.3 / 20.119.16.105, www CNAME + asuid.www TXT; Static Web Apps use
ALIAS) → Azure managed certificate per hostname → verify HTTPS 200 on apex
and www → verify /api/health db:true where applicable.

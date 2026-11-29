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

**Generic result pattern (Nov 28, 2026 — library-level, all portals):**
- **Greeting:** the panel takes a `greeting` prop — a host-specific,
  worthwhile opening message (what the panel can answer, with example
  asks). Never a placeholder or test text.
- **Result table:** an answer may carry `items: AskItem[]`
  (`{ label, sub?, onClick? }`), built by the host from its own API
  results. The panel renders them as a clickable table under the answer
  text. Row clicks run the host's handler; by convention that is
  **scroll to the matching card + highlight it** — never playback,
  never navigation away, never a state-changing action.
- **Single result:** use the context chip (`chipLabel`/`onChipClick`)
  with the same scroll + highlight behavior.
- **Links in answer text** render clickable and copyable; the chat list
  auto-scrolls to the newest answer.

**Theming (Nov 28, 2026):** panel colors come from CSS variables
(`--portal-accent`, `--portal-accent-hover`, `--portal-text`,
`--portal-muted`, `--portal-border`, `--portal-danger`,
`--portal-highlight`, `--portal-surface`, `--portal-surface-alt`,
`--portal-hover-bg`) which the HOST defines (on `:root`, `body`, or
`.portal-ask-panel`). The library defines no theme colors of its own;
fallbacks inside the library chain to other variables only. A hosting portal
overrides them in its own stylesheet to match its palette — e.g.
Weekend RV Getaway uses its site's #1463a5 accent set. Components must
not hardcode theme colors; new colored elements use the variables.

**Per-item action buttons — noted Nov 28, 2026, DEFERRED (his words:
"leave for later"):** when a result line item has actions available,
its row in the panel should show those actions as buttons — e.g. a trip
with a video and a map shows **Watch** and **Map** buttons on its row.
AskItem therefore gains an optional `actions?: { label, onClick }[]`
alongside the row click (scroll + highlight). Related, also deferred:
asking "show me the summary for that" should render a summary view of
the item, and where the item can be changed, an **Update** button —
host supplies the summary content and the update action; the panel
only renders them.

**Chat integration scope (confirmed Nov 28, 2026):** the same chat
interface goes on ALL portals — Weekend RV Getaway (done, pilot),
PayLedger at ojas.here (behind login, audited actions), and Ojas
Profile on BOTH flavors, the main one and the second (professional /
Playground) one, which share the one panel component.

**Mobile panel rules (Nov 28, 2026, his live-test feedback):** (1) The Ask FAB is a dark, labelled pill — "💬 Ask" — in the host's darker hover shade, with a light ring, a strong shadow and z-index above other floating panels, so it is findable on any background and never hides behind another panel. (2) The panel resizes by touch: pointer-event grips with `touch-action: none` on the LEFT edge (width) and the TOP-LEFT corner (width + height) — the free edges of a right/bottom-anchored panel; CSS-only resizing does not work on touch. (3) On small screens (<640px) the RESTORED panel is a compact bottom sheet (~55dvh) so the page content stays visible above it; maximize still goes full-screen. (4) Header maximize/restore uses SVG icons, never font glyphs (🗖/🗗 render inconsistently). (5) The question input enables the browser's built-in spellcheck (`spellCheck`) — underlines and suggestions only; it never alters what is sent.
**Three toggle states (Nov 28, 2026):** the size button cycles compact -> normal -> max -> compact. Compact is a small panel (~360px wide, ~38dvh high) that leaves the page visible — added because restore-to-normal alone did not shrink the panel enough on mobile.

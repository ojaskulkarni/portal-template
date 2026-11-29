# Components (real code, added 2026-11-28)

- `AskPanel.tsx` (144 lines) — floating orange 💬 button + draggable panel per TEMPLATE_SPEC §5: maximize/restore, bright-red close, Reset, answers only in panel, speaker toggle, per-answer ExportToolbar.
- `ChartPanel.tsx` — Recharts pie panel per §6: by period, click slice → onNavigate(key), totals via num().
- `ExportToolbar.tsx` — Copy | Export (one button) | Speak per §5; Export hidden for internet-only answers.
- `DraggableCard.tsx` — Bootstrap card, ⠿ box handle, ↘ grip + right-edge resize (260–760px, compact <330px) per §3–§4.
- `index.ts` — barrel exports for React consumers.
- `../web-components/register.ts` — wraps these as Custom Elements
  (<portal-ask-panel>) so Angular hosts (Ojas Profile) load ONE bundle and
  use plain tags, with CUSTOM_ELEMENTS_SCHEMA; function props are set as
  element properties.

These are the v1 starter implementations of the settled behavior contracts.
The production extraction step (migration plan §9) replaces AskPanel's
internals with the verified kulkarni.here panel code without changing
its props.

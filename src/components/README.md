# Starter components (copy, do not redesign per portal)

- `AskPanel.tsx` — floating orange 💬 button + draggable panel per TEMPLATE_SPEC §5. Stub: wire `onAsk` to the portal's Ask engine / API.
- `ChartPanel.tsx` — Recharts wrapper per §6: period-based data, click segment → `onNavigate(key)`, totals via `num()`.
- `ExportToolbar.tsx` — Copy | Export (Excel/CSV/Word) | Speak per §5; hide Export when `source === 'internet'`.
- `DraggableCard.tsx` — Bootstrap card, whole-card drag, ⠿ box handle, ↘ grip + right-edge resize per §3–§4.

These are starter stubs capturing the settled behavior contracts; each new
portal copies them and fills in its data source (`src/lib/data-source.ts`,
ApiSource pattern) without changing the interaction rules.

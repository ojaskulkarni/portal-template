import React, { useRef, useState } from 'react';

export interface DraggableCardProps {
  id: string;
  title: string;
  children: React.ReactNode;
  /** Controlled width (px). Persisted by the parent per card id. */
  width?: number;
  onWidthChange?: (id: string, width: number) => void;
  draggableProps?: React.HTMLAttributes<HTMLDivElement>;
}

/**
 * Bootstrap card with the settled drag/resize contract — TEMPLATE_SPEC §3–§4.
 * - The ⠿ handle is a visible bordered BOX cue only; the parent wires
 *   whole-card drag (React: dnd-kit / HTML5 DnD; Angular variant: CDK).
 * - Width resize via the ↘ corner grip AND the right-edge strip, one
 *   pointer-capture handler; resize never starts a drag.
 * - Clamp 260–760px, default 340px; below 330px render the compact variant.
 * - Touch drag (parent) must use a ~300ms press-and-hold so swipes scroll.
 */
export function DraggableCard({ id, title, children, width = 340, onWidthChange, draggableProps }: DraggableCardProps) {
  const [liveWidth, setLiveWidth] = useState(width);
  // Mirror of liveWidth for endResize: reading state there can be one
  // render stale if pointerup follows the last pointermove closely,
  // which made the reported width lag the clamped width in tests.
  const liveWidthRef = useRef(width);
  const startRef = useRef<{ x: number; w: number } | null>(null);
  const compact = liveWidth < 330;
  const clamp = (w: number) => Math.min(760, Math.max(260, w));

  const beginResize = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    startRef.current = { x: e.clientX, w: liveWidthRef.current };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const moveResize = (e: React.PointerEvent) => {
    if (!startRef.current) return;
    const next = clamp(startRef.current.w + (e.clientX - startRef.current.x));
    liveWidthRef.current = next;
    setLiveWidth(next);
  };
  const endResize = () => {
    if (startRef.current && onWidthChange) onWidthChange(id, liveWidthRef.current);
    startRef.current = null;
  };

  return (
    <article className={`card portal-card${compact ? ' portal-card-compact' : ''}`}
      style={{ width: liveWidth, position: 'relative', userSelect: 'none' }}
      data-card-id={id} {...draggableProps}>
      <header className="card-header d-flex align-items-center gap-2">
        <span aria-hidden="true" title=""
          style={{ border: '1px solid var(--line, var(--portal-border))', borderRadius: 4, padding: '0 6px', cursor: 'grab' }}>⠿</span>
        <strong className="flex-grow-1">{title}</strong>
      </header>
      <div className="card-body">{children}</div>

      {/* Right-edge resize strip */}
      <div role="separator" aria-label="Resize card width"
        onPointerDown={beginResize} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize}
        style={{ position: 'absolute', top: 0, right: 0, width: 8, height: '100%', cursor: 'ew-resize', touchAction: 'none' }} />
      {/* ↘ corner grip */}
      <div aria-hidden="true"
        onPointerDown={beginResize} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize}
        style={{ position: 'absolute', right: 2, bottom: 2, border: '1px solid var(--line, var(--portal-border))',
          borderRadius: 4, padding: '0 4px', cursor: 'nwse-resize', touchAction: 'none', background: 'var(--surface-soft, var(--portal-surface-alt))' }}>↘</div>
    </article>
  );
}

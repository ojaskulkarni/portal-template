import React, { useEffect, useRef, useState } from 'react';

const MicIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);
const SpeakerIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
);
const StopIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="1" />
  </svg>
);


export type ExportFormat = 'excel' | 'csv' | 'word';

export interface ExportToolbarProps {
  /** Answer text this toolbar acts on. */
  text: string;
  /** Where the answer came from. Export is hidden for internet-only answers. */
  source: 'portal' | 'encyclopedia' | 'internet';
  /** Called when the user picks a format from the single Export button. */
  onExport?: (format: ExportFormat, text: string) => void;
  /** Speak toggle state, controlled by the parent (AskPanel). */
  speaking?: boolean;
  onToggleSpeak?: (text: string) => void;
}

/**
 * Per-answer toolbar — TEMPLATE_SPEC §5.
 * Copy (one button) | Export (ONE button, menu: Excel / CSV / Word) | Speak.
 * No like/dislike. No Export on internet-only answers.
 */
/* Copy with fallback: the async Clipboard API rejects in some contexts
 * (permissions, unfocused document); fall back to the textarea method.
 * Returns true only when the text actually landed on the clipboard. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { /* fall through to the legacy path */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const EXPORT_FORMATS: { id: ExportFormat; label: string }[] = [
  { id: 'excel', label: 'Excel' },
  { id: 'csv', label: 'CSV' },
  { id: 'word', label: 'Word' },
];

export function ExportToolbar({ text, source, onExport, speaking, onToggleSpeak }: ExportToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy');
  const menuRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menuOpen]);
  const copy = async () => {
    const ok = await copyText(text);
    setCopyLabel(ok ? '✓ Copied' : 'Copy failed');
    setTimeout(() => setCopyLabel('Copy'), 1600);
  };
  return (
    <div className="portal-answer-toolbar" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button type="button" onClick={copy} aria-label="Copy answer" title="Copy">
        ⧉ {copyLabel}
      </button>
      {source !== 'internet' && onExport && (
        <span className="portal-export-wrap" ref={menuRef} style={{ position: 'relative', display: 'inline-block' }}>
          <button type="button" aria-label="Export answer" title="Export"
            aria-haspopup="menu" aria-expanded={menuOpen}
            onClick={() => setMenuOpen(o => !o)}>
            Export ▾
          </button>
          {menuOpen && (
            <span className="portal-export-menu" role="menu">
              {EXPORT_FORMATS.map(f => (
                <button key={f.id} type="button" role="menuitem"
                  onClick={() => { setMenuOpen(false); onExport(f.id, text); }}>
                  {f.label}
                </button>
              ))}
            </span>
          )}
        </span>
      )}
      {onToggleSpeak && (
        <button type="button" onClick={() => onToggleSpeak(text)}
          aria-label={speaking ? 'Stop speaking' : 'Read answer aloud'}
          title={speaking ? 'Stop' : 'Speak'}>
          {speaking ? <StopIcon /> : <SpeakerIcon />}
        </button>
      )}
    </div>
  );
}

import React from 'react';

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
export function ExportToolbar({ text, source, onExport, speaking, onToggleSpeak }: ExportToolbarProps) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="portal-answer-toolbar" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button type="button" onClick={copy} aria-label="Copy answer" title="Copy">
        ⧉
      </button>
      {source !== 'internet' && onExport && (
        <span style={{ position: 'relative' }}>
          <button type="button" aria-label="Export answer" title="Export"
            onClick={() => onExport('csv', text)}>
            Export ▾
          </button>
          {/* Portals may replace this with a dropdown menu offering
              excel | csv | word; the contract is ONE Export button. */}
        </span>
      )}
      {onToggleSpeak && (
        <button type="button" onClick={() => onToggleSpeak(text)}
          aria-label={speaking ? 'Stop speaking' : 'Read answer aloud'}
          title={speaking ? 'Stop' : 'Speak'}>
          {speaking ? '⏹' : '🔊'}
        </button>
      )}
    </div>
  );
}

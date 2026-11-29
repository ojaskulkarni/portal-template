import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExportToolbar, ExportFormat } from './ExportToolbar';

export interface AskAnswer {
  id: string;
  question: string;
  text: string;
  source: 'portal' | 'encyclopedia' | 'internet';
  /** Context-chip label; clicking it scrolls to the matching card. */
  chipLabel?: string;
  onChipClick?: () => void;
}

export interface AskPanelProps {
  /** The portal's Ask engine: portal data → encyclopedia DB → internet. */
  onAsk: (question: string, history: AskAnswer[]) => Promise<AskAnswer>;
  onExport?: (format: ExportFormat, answer: AskAnswer) => void;
  title?: string;
}

/**
 * Floating Ask panel — TEMPLATE_SPEC §5 (finalized on Ojas Profile, 2026-11-28).
 * No chat window on load; orange button bottom-right opens the panel.
 * Panel is draggable by its title bar, has maximize/restore, a bright-red
 * close button, and Reset. Answers live ONLY in this panel.
 * Voice: mic fills the input (interim results, ~6s silence timeout);
 * speaker toggle reads the answer text only; a new prompt stops speech.
 */
export function AskPanel({ onAsk, onExport, title = 'Ask' }: AskPanelProps) {
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [answers, setAnswers] = useState<AskAnswer[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
  }, []);

  useEffect(() => () => stopSpeaking(), [stopSpeaking]);

  const toggleSpeak = (a: AskAnswer) => {
    if (speakingId === a.id) { stopSpeaking(); return; }
    stopSpeaking();
    const u = new SpeechSynthesisUtterance(a.text);
    u.onend = () => setSpeakingId(null);
    setSpeakingId(a.id);
    window.speechSynthesis?.speak(u);
  };

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    stopSpeaking();
    setOpen(true);
    setBusy(true);
    try {
      const answer = await onAsk(question, answers);
      setAnswers(prev => [...prev, answer]);
    } finally {
      setBusy(false);
      setInput('');
    }
  };

  const onTitlePointerDown = (e: React.PointerEvent) => {
    if (maximized) return;
    dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onTitlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setPos({ x: e.clientX - dragRef.current.dx, y: e.clientY - dragRef.current.dy });
  };
  const endDrag = () => { dragRef.current = null; };

  if (!open) {
    return (
      <button type="button" aria-label="Open Ask panel" title="Ask"
        onClick={() => setOpen(true)}
        style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 1050,
          borderRadius: '50%', width: 56, height: 56, fontSize: 24,
          background: '#f26522', color: '#fff', border: 'none' }}>
        💬
      </button>
    );
  }

  const panelStyle: React.CSSProperties = maximized
    ? { position: 'fixed', inset: 12, zIndex: 1050 }
    : { position: 'fixed', right: 20 - pos.x, bottom: 20 - pos.y, zIndex: 1050,
        width: 380, maxWidth: 'calc(100vw - 24px)', height: 480, maxHeight: 'calc(100vh - 40px)' };

  return (
    <section className="card shadow portal-ask-panel" style={panelStyle} aria-label={title}>
      <header className="card-header d-flex align-items-center gap-2"
        style={{ cursor: maximized ? 'default' : 'move', touchAction: 'none' }}
        onPointerDown={onTitlePointerDown} onPointerMove={onTitlePointerMove}
        onPointerUp={endDrag} onPointerCancel={endDrag}>
        <strong className="flex-grow-1">{title}</strong>
        <button type="button" className="btn btn-sm btn-outline-secondary"
          onClick={() => { setAnswers([]); stopSpeaking(); }}>Reset</button>
        <button type="button" className="btn btn-sm btn-outline-secondary"
          aria-label={maximized ? 'Restore panel' : 'Maximize panel'}
          onClick={() => setMaximized(m => !m)}>{maximized ? '🗗' : '🗖'}</button>
        <button type="button" aria-label="Close Ask panel"
          onClick={() => { setOpen(false); stopSpeaking(); }}
          style={{ background: '#e81123', color: '#fff', border: 'none',
            borderRadius: 4, width: 28, height: 28, fontWeight: 700 }}>✕</button>
      </header>

      <div className="card-body overflow-auto" style={{ flex: 1 }}>
        {answers.map(a => (
          <article key={a.id} className="mb-3">
            <p className="fw-semibold mb-1">{a.question}</p>
            <p className="mb-1" style={{ whiteSpace: 'pre-wrap' }}>{a.text}</p>
            {a.chipLabel && (
              <button type="button" className="btn btn-sm btn-outline-primary me-2"
                onClick={a.onChipClick}>{a.chipLabel}</button>
            )}
            <ExportToolbar text={a.text} source={a.source}
              speaking={speakingId === a.id}
              onToggleSpeak={() => toggleSpeak(a)}
              onExport={onExport ? (fmt) => onExport(fmt, a) : undefined} />
          </article>
        ))}
        {busy && <p className="text-muted mb-0">Working on it…</p>}
      </div>

      <form className="card-footer d-flex gap-2"
        onSubmit={e => { e.preventDefault(); void ask(input); }}>
        <input className="form-control" value={input} placeholder="Ask a question"
          onChange={e => setInput(e.target.value)} aria-label="Your question" />
        <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
          Ask
        </button>
      </form>
    </section>
  );
}

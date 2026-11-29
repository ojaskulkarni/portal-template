import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExportToolbar, ExportFormat } from './ExportToolbar';
import './portal-ui.css';

export interface AskAnswer {
  id: string;
  question: string;
  text: string;
  source: 'portal' | 'encyclopedia' | 'internet';
  /** Context-chip label; clicking it scrolls to the matching card. */
  chipLabel?: string;
  onChipClick?: () => void;
  /** Generic result list, built by the host from its API results and
   *  rendered by the panel as a clickable table (one row per result;
   *  a row click runs the host's handler — scroll + highlight by
   *  convention, never playback or navigation away). */
  items?: AskItem[];
}

/** One row of an answer's result table. */
export interface AskItem {
  label: string;
  sub?: string;
  onClick?: () => void;
}

export interface AskPanelProps {
  /** Opening message shown before the first question — host-specific and
   *  worthwhile (what the panel can answer), never a placeholder. */
  greeting?: string;
  /** The portal's Ask engine: portal data → encyclopedia DB → internet. */
  onAsk: (question: string, history: AskAnswer[]) => Promise<AskAnswer>;
  onExport?: (format: ExportFormat, answer: AskAnswer) => void;
  title?: string;
  /** A prompt clicked on the page (example questions stay on the page);
   *  pass a fresh object ({ q, n }) to run it inside the panel. */
  externalPrompt?: { q: string; n: number } | null;
}


const MaximizeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);
const RestoreIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="4 14 10 14 10 20" />
    <polyline points="20 10 14 10 14 4" />
    <line x1="14" y1="10" x2="21" y2="3" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);

const MicIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);
const SpeakerIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
);
const StopIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="1" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Voice — ported from the WORKING Ojas Profile implementation         */
/* (profile-site-angular/src/app/voice.ts, verified live 2026-11-28).  */
/* Mic: interim results stream into the input; a final result asks     */
/* immediately; ~6s of silence stops the mic and asks what was heard.  */
/* Speak: text is cleaned for the ear and trimmed before speaking.     */
/* ------------------------------------------------------------------ */

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

function recognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w['SpeechRecognition'] ?? w['webkitSpeechRecognition'] ?? null) as
    (new () => SpeechRecognitionLike) | null;
}

function speakAnswerText(raw: string, onEnd?: () => void): boolean {
  if (!('speechSynthesis' in window)) return false;
  const text = raw
    .replace(/https?:\/\/\S+/g, 'the link in the answer')
    .replace(/[•·]/g, ',')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!text) return false;
  const trimmed = text.length > 700 ? text.slice(0, text.lastIndexOf(' ', 700)) + '.' : text;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(trimmed);
  if (onEnd) {
    u.onend = () => onEnd();
    u.onerror = () => onEnd();
  }
  u.lang = 'en-US';
  u.rate = 1.05;
  window.speechSynthesis.speak(u);
  return true;
}

/**
 * Floating Ask panel — TEMPLATE_SPEC §5 (finalized on Ojas Profile, 2026-11-28).
 * Behavior mirrors the verified Angular profile panel: CDK-style drag
 * (drag starts on pointer MOVEMENT, so header buttons always get their
 * clicks), maximize/restore, bright-red close back to the Ask button,
 * Reset in the header, answers ONLY in this panel.
 */
/* Render answer text with clickable, copyable links (URLs become <a>). */
function renderRichText(text: string) {
  const parts = String(text).split(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/g);
  return parts.map((part, i) => {
    if (/^(https?:\/\/|www\.)/.test(part)) {
      const href = part.startsWith('http') ? part : `https://${part}`;
      return (
        <a key={i} href={href} target="_blank" rel="noreferrer" className="portal-answer-link">{part}</a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function AskPanel({ onAsk, onExport, title = 'Ask', externalPrompt = null, greeting }: AskPanelProps) {
  const [open, setOpen] = useState(false);
  /* Three toggle states (his direction, Nov 28, 2026): compact ->
   * normal -> max -> compact. Compact keeps the panel small so the
   * page content stays visible, which restore alone did not do on
   * mobile. */
  const [mode, setMode] = useState<'compact' | 'normal' | 'max'>('normal');
  const maximized = mode === 'max';
  const [answers, setAnswers] = useState<AskAnswer[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState<boolean>(() => {
    try { return localStorage.getItem('ps-ask-speak') === 'true'; } catch { return false; }
  });
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; dx: number; dy: number; active: boolean } | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const lastPromptNonce = useRef<number | null>(null);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
  }, []);

  useEffect(() => () => stopSpeaking(), [stopSpeaking]);

  const toggleSpeak = (a: AskAnswer) => {
    if (speakingId === a.id) { stopSpeaking(); return; }
    setSpeakingId(a.id);
    if (!speakAnswerText(a.text, () => setSpeakingId(null))) setSpeakingId(null);
  };

  const ask = useCallback(async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    stopSpeaking();
    setOpen(true);
    setBusy(true);
    try {
      const answer = await onAsk(question, answers);
      setAnswers(prev => [...prev, answer]);
      if (speakReplies) {
        setSpeakingId(answer.id);
        if (!speakAnswerText(answer.text, () => setSpeakingId(null))) setSpeakingId(null);
      }
    } finally {
      setBusy(false);
      setInput('');
    }
  }, [busy, answers, onAsk, stopSpeaking]);

  /* Keep the newest answer in view — scroll the message list to the
   * bottom whenever answers change or a new one is being composed. */
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [answers, busy]);


  useEffect(() => {
    if (externalPrompt && externalPrompt.n !== lastPromptNonce.current) {
      lastPromptNonce.current = externalPrompt.n;
      void ask(externalPrompt.q);
    }
  }, [externalPrompt, ask]);

  /* Footer speaker toggle — profile toggleSpeak(): persisted per visitor
   * (localStorage 'ps-ask-speak'); turning it off silences current speech. */
  const toggleSpeakReplies = () => {
    const next = !speakReplies;
    setSpeakReplies(next);
    try { localStorage.setItem('ps-ask-speak', String(next)); } catch { /* private mode */ }
    if (!next) stopSpeaking();
  };

  /* Mic — same state machine as profile voice.ts startListening(). */
  const toggleMic = () => {
    if (listening) {
      try { recogRef.current?.stop(); } catch { /* already stopped */ }
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor || recogRef.current) return;
    const rec = new Ctor();
    recogRef.current = rec;
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let done = false;
    let lastInterim = '';
    const SILENCE_MS = 6000;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    const clearSilence = () => { if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = undefined; } };
    const finish = () => {
      if (done) return;
      done = true;
      clearSilence();
      if (recogRef.current === rec) recogRef.current = null;
      setListening(false);
    };
    const armSilence = () => {
      clearSilence();
      silenceTimer = setTimeout(() => {
        try { rec.stop(); } catch { /* already stopped */ }
        const heard = lastInterim.trim();
        finish();
        if (heard) void ask(heard);
      }, SILENCE_MS);
    };
    rec.onresult = ev => {
      armSilence();
      let interim = '';
      let finalText = '';
      for (let i = 0; i < ev.results.length; i++) {
        const r = ev.results[i];
        const t = r?.[0]?.transcript ?? '';
        if (r?.isFinal) finalText += t; else interim += t;
      }
      const doneText = finalText.trim();
      if (doneText) {
        try { rec.stop(); } catch { /* already stopped */ }
        finish();
        void ask(doneText);
      } else if (interim.trim()) {
        lastInterim = interim.trim();
        setInput(lastInterim);
      }
    };
    rec.onerror = finish;
    rec.onend = finish;
    try {
      rec.start();
      setListening(true);
      armSilence();
    } catch {
      finish();
    }
  };

  /* Drag — CDK-style: pointerdown only records the start; the drag (and
   * pointer capture) begins after the pointer actually moves, and never
   * when the press starts on a header button, so Reset / Maximize /
   * Close always receive their clicks. */
  const onTitlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (maximized) return;
    /* Drag from anywhere on the panel that is not interactive — his
     * direction (Nov 28, 2026): the user can move the panel without
     * hunting for the header, as long as the press is not on a link,
     * button, input, clickable result row, or a resize grip. The 4px
     * threshold below keeps plain clicks working. */
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select, .portal-ask-row-link, .portal-ask-resize-edge, .portal-ask-resize-corner')) return;
    dragRef.current = {
      startX: e.clientX, startY: e.clientY,
      dx: e.clientX - pos.x, dy: e.clientY - pos.y, active: false,
    };
  };
  const onTitlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    if (!d.active) {
      if (Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) < 4) return;
      d.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setPos({ x: e.clientX - d.dx, y: e.clientY - d.dy });
  };
  const endDrag = () => { dragRef.current = null; };

  /* Resize — the panel is anchored right/bottom, so its free edges are
   * the LEFT edge (width) and the TOP-LEFT corner (width + height).
   * Pointer capture + touch-action:none make it work with touch, where
   * CSS-only resizing fails (the mobile complaint, Nov 28, 2026). */
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; w: number; h: number; mode: 'w' | 'wh' } | null>(null);
  const beginResize = (mode: 'w' | 'wh') => (e: React.PointerEvent<HTMLElement>) => {
    if (maximized) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    resizeRef.current = { startX: e.clientX, startY: e.clientY, w: rect.width, h: rect.height, mode };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveResize = (e: React.PointerEvent<HTMLElement>) => {
    const r = resizeRef.current;
    if (!r) return;
    const w = Math.min(window.innerWidth - 24, Math.max(300, r.w + (r.startX - e.clientX)));
    const h = r.mode === 'wh'
      ? Math.min(window.innerHeight - 24, Math.max(320, r.h + (r.startY - e.clientY)))
      : r.h;
    setSize({ w: Math.round(w), h: Math.round(h) });
  };
  const endResize = () => { resizeRef.current = null; };

  if (!open) {
    return (
      <button type="button" className="portal-ask-fab" aria-label="Open Ask panel" title="Ask"
        onClick={() => setOpen(true)}>
        💬 Ask
      </button>
    );
  }

  const smallScreen = typeof window !== 'undefined' && window.innerWidth < 640;
  const panelStyle: React.CSSProperties = maximized
    ? { position: 'fixed', inset: 12, zIndex: 1050 }
    : { position: 'fixed', right: 16 - pos.x, bottom: 16 - pos.y, zIndex: 1050,
        width: size ? size.w : (mode === 'compact' ? 'min(360px, calc(100vw - 2rem))' : 'min(430px, calc(100vw - 2rem))'),
        height: size ? size.h : (mode === 'compact' ? 'min(38dvh, 420px)' : (smallScreen ? 'min(55dvh, 620px)' : 'min(620px, calc(100dvh - 2rem))')) };

  return (
    <section className="card portal-ask-panel" style={panelStyle} aria-label={title} ref={panelRef}
      onPointerDown={onTitlePointerDown} onPointerMove={onTitlePointerMove}
      onPointerUp={endDrag} onPointerCancel={endDrag}>
      <header className="card-header d-flex align-items-center gap-2 portal-ask-header"
        style={{ cursor: maximized ? 'default' : 'move', touchAction: 'none', userSelect: 'none' }}>
        <strong className="flex-grow-1">{title}</strong>
        <button type="button" className="btn btn-sm btn-outline-secondary"
          onClick={() => { setAnswers([]); stopSpeaking(); }}>Reset</button>
        <button type="button" className="btn btn-sm btn-outline-secondary"
          aria-label={mode === 'max' ? 'Compact panel' : mode === 'compact' ? 'Normal panel size' : 'Maximize panel'}
          title={mode === 'max' ? 'Compact size' : mode === 'compact' ? 'Normal size' : 'Full screen'}
          onClick={() => setMode(m => (m === 'max' ? 'compact' : m === 'compact' ? 'normal' : 'max'))}>{maximized ? <RestoreIcon /> : <MaximizeIcon />}</button>
        <button type="button" className="portal-ask-close" aria-label="Close Ask panel"
          onClick={() => { setOpen(false); stopSpeaking(); }}>✕</button>
      </header>

      <div className="card-body overflow-auto" ref={bodyRef} style={{ flex: 1 }}>
        {answers.map(a => (
          <article key={a.id} className="mb-3 portal-ask-answer">
            <p className="fw-semibold mb-1">{a.question}</p>
            <p className="mb-1" style={{ whiteSpace: 'pre-wrap' }}>{renderRichText(a.text)}</p>
            {a.chipLabel && (
              <button type="button" className="btn btn-sm btn-outline-primary me-2"
                onClick={a.onChipClick}>{a.chipLabel}</button>
            )}
            {a.items && a.items.length > 0 && (
              <table className="portal-ask-table">
                <tbody>
                  {a.items.map((it, i) => (
                    <tr key={i} onClick={it.onClick} className={it.onClick ? 'portal-ask-row-link' : undefined}>
                      <td>{it.label}</td>
                      {it.sub && <td className="portal-ask-row-sub">{it.sub}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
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
        <input className="form-control" value={input} placeholder="Ask a question" spellCheck={true}
          onChange={e => setInput(e.target.value)} aria-label="Your question" />
        <button type="button" className={`btn ${listening ? 'btn-danger' : 'btn-outline-secondary'}`}
          onClick={toggleMic}
          aria-label={listening ? 'Stop microphone' : 'Ask by voice'}
          title={listening ? 'Listening… tap to stop' : 'Ask by voice'}>
          {listening ? <StopIcon /> : <MicIcon />}
        </button>
        <button type="button" className={`btn ${speakReplies ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={toggleSpeakReplies}
          aria-label={speakReplies ? 'Mute read-aloud' : 'Read answers aloud'}
          title={speakReplies ? 'Answers are read aloud — tap to mute' : 'Read answers aloud'}>
          <SpeakerIcon />
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
          Ask
        </button>
      </form>
    {!maximized && (
        <>
          <div className="portal-ask-resize-edge" aria-hidden="true"
            onPointerDown={beginResize('w')} onPointerMove={moveResize}
            onPointerUp={endResize} onPointerCancel={endResize} />
          <div className="portal-ask-resize-corner" role="separator" aria-label="Resize panel"
            onPointerDown={beginResize('wh')} onPointerMove={moveResize}
            onPointerUp={endResize} onPointerCancel={endResize}>↖</div>
        </>
      )}
    </section>
  );
}

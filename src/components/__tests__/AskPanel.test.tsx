import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AskPanel, type AskAnswer } from '../AskPanel';

const answer: AskAnswer = {
  id: 'a1',
  question: 'Where did you work in Charlotte?',
  text: 'Two roles. Details at https://example.com/roles',
  source: 'portal',
};

function setup(extra: Partial<React.ComponentProps<typeof AskPanel>> = {}) {
  const onAsk = vi.fn(async (q: string): Promise<AskAnswer> => ({ ...answer, question: q }));
  const onExport = vi.fn();
  render(<AskPanel title="Ask Test" onAsk={onAsk} onExport={onExport} {...extra} />);
  return { onAsk, onExport };
}

function openPanel() {
  fireEvent.click(screen.getByRole('button', { name: 'Open Ask panel' }));
}

async function askQuestion(q = 'Where did you work in Charlotte?') {
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: q } });
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
}

describe('AskPanel', () => {
  it('shows only the floating Ask button until opened', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Open Ask panel' })).toBeTruthy();
    expect(screen.queryByLabelText('Your question')).toBeNull();
    openPanel();
    expect(screen.getByLabelText('Your question')).toBeTruthy();
  });

  it('asks through onAsk and renders the answer with a clickable link', async () => {
    const { onAsk } = setup();
    openPanel();
    await askQuestion();
    expect(onAsk).toHaveBeenCalledTimes(1);
    const link = await screen.findByRole('link');
    expect(link.getAttribute('href')).toBe('https://example.com/roles');
    // Per-answer toolbar is present for portal answers.
    expect(screen.getByRole('button', { name: 'Copy answer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export answer' })).toBeTruthy();
  });

  it('hides Export for internet-only answers', async () => {
    const onAsk = vi.fn(async (q: string): Promise<AskAnswer> => ({
      id: 'a2', question: q, text: 'From the web', source: 'internet',
    }));
    render(<AskPanel title="Ask Test" onAsk={onAsk} onExport={vi.fn()} />);
    openPanel();
    await askQuestion('Anything');
    await screen.findByText('From the web');
    expect(screen.queryByRole('button', { name: 'Export answer' })).toBeNull();
  });

  it('header size button cycles normal -> max -> compact -> normal', () => {
    setup();
    openPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Maximize panel' }));
    expect(screen.getByRole('button', { name: 'Compact panel' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Compact panel' }));
    expect(screen.getByRole('button', { name: 'Normal panel size' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Normal panel size' }));
    expect(screen.getByRole('button', { name: 'Maximize panel' })).toBeTruthy();
  });

  it('Reset clears answers and Close returns to the floating button', async () => {
    setup();
    openPanel();
    await askQuestion();
    await screen.findByRole('link');
    // Pointer press first, then click: the drag handler must not swallow
    // header-button clicks (regression, 2026-11-28).
    const reset = screen.getByRole('button', { name: 'Reset' });
    fireEvent.pointerDown(reset);
    fireEvent.click(reset);
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close Ask panel' }));
    expect(screen.getByRole('button', { name: 'Open Ask panel' })).toBeTruthy();
  });

  it('speaker toggle flips its pressed state', () => {
    setup();
    openPanel();
    const toggle = screen.getByRole('button', { name: 'Read answers aloud' });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Mute read-aloud' })).toBeTruthy();
  });
});

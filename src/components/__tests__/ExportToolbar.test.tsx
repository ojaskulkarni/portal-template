import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExportToolbar } from '../ExportToolbar';

describe('ExportToolbar', () => {
  it('renders Copy and Speak, and Export for portal answers', () => {
    render(<ExportToolbar text="hello" source="portal" onExport={vi.fn()} onToggleSpeak={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Copy answer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export answer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Read answer aloud' })).toBeTruthy();
  });

  it('hides Export for internet-only answers', () => {
    render(<ExportToolbar text="hello" source="internet" onExport={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Export answer' })).toBeNull();
  });

  it('Export menu offers Excel, CSV and Word and reports the choice', () => {
    const onExport = vi.fn();
    render(<ExportToolbar text="hello" source="encyclopedia" onExport={onExport} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export answer' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excel' }));
    expect(onExport).toHaveBeenCalledWith('excel', 'hello');
  });

  it('Speak button toggles to Stop while speaking', () => {
    const onToggleSpeak = vi.fn();
    render(<ExportToolbar text="hello" source="portal" speaking onToggleSpeak={onToggleSpeak} />);
    const btn = screen.getByRole('button', { name: 'Stop speaking' });
    fireEvent.click(btn);
    expect(onToggleSpeak).toHaveBeenCalledWith('hello');
  });
});

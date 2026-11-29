import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DraggableCard } from '../DraggableCard';

describe('DraggableCard', () => {
  it('renders title and children at the default width', () => {
    const { container } = render(
      <DraggableCard id='c1' title='Trips'><p>Body text</p></DraggableCard>);
    expect(screen.getByText('Trips')).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
    const card = container.querySelector('[data-card-id="c1"]') as HTMLElement;
    expect(card.style.width).toBe('340px');
    expect(card.className).not.toContain('portal-card-compact');
  });

  it('uses the compact variant below 330px', () => {
    const { container } = render(
      <DraggableCard id='c2' title='Small' width={300}><p>x</p></DraggableCard>);
    const card = container.querySelector('[data-card-id="c2"]') as HTMLElement;
    expect(card.className).toContain('portal-card-compact');
  });

  it('resizing via the edge strip reports the new width on release', () => {
    const onWidthChange = vi.fn();
    render(<DraggableCard id='c3' title='Resize' width={340} onWidthChange={onWidthChange}><p>x</p></DraggableCard>);
    const strip = screen.getByRole('separator', { name: 'Resize card width' });
    fireEvent.pointerDown(strip, { clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(strip, { clientX: 200, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onWidthChange).toHaveBeenCalledWith('c3', 440);
  });

  it('clamps resize width to 760px maximum and 260px minimum', () => {
    const onWidthChange = vi.fn();
    render(<DraggableCard id='c4' title='Clamp' width={340} onWidthChange={onWidthChange}><p>x</p></DraggableCard>);
    const strip = screen.getByRole('separator', { name: 'Resize card width' });
    fireEvent.pointerDown(strip, { clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(strip, { clientX: 1000, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onWidthChange).toHaveBeenLastCalledWith('c4', 760);
    fireEvent.pointerDown(strip, { clientX: 1000, pointerId: 1 });
    fireEvent.pointerMove(strip, { clientX: 0, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onWidthChange).toHaveBeenLastCalledWith('c4', 260);
  });
});

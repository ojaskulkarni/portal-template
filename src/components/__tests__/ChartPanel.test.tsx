import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChartPanel } from '../ChartPanel';

// ResponsiveContainer measures its parent in a real browser; in jsdom
// give it a fixed size so Recharts renders instead of collapsing to 0.
vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) =>
      React.cloneElement(children, { width: 400, height: 300 }),
  };
});

describe('ChartPanel', () => {
  it('renders the total of all slices', () => {
    render(<ChartPanel slices={[
      { key: 'room', label: 'Room', value: 100 },
      { key: 'bills', label: 'Bills', value: 250 },
    ]} />);
    expect(screen.getByText('Total: 350')).toBeTruthy();
  });

  it('counts null and undefined values as 0 in the total', () => {
    render(<ChartPanel slices={[
      { key: 'a', label: 'A', value: null },
      { key: 'b', label: 'B', value: undefined },
      { key: 'c', label: 'C', value: 50 },
    ]} />);
    expect(screen.getByText('Total: 50')).toBeTruthy();
  });

  it('renders with no slices as Total: 0', () => {
    render(<ChartPanel slices={[]} />);
    expect(screen.getByText('Total: 0')).toBeTruthy();
  });
});

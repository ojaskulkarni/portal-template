import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { num } from '../lib/num';

export interface ChartSlice {
  /** Stable key; clicking a slice navigates to the matching grid/card. */
  key: string;
  label: string;
  value: number | null | undefined;
}

export interface ChartPanelProps {
  /** Slices for ONE period (pay cycle, trip, month) — charts are BY PERIOD. */
  slices: ChartSlice[];
  onNavigate?: (key: string) => void;
}

const COLORS = ['#5b84ae', '#7fa6c9', '#a8c3dd', '#4a6d8c', '#89a9c4', '#c2d4e6'];

/**
 * Charts tab panel — TEMPLATE_SPEC §6.
 * Recharts only (free, no licensed grid/chart). Totals use num() so null
 * values count as 0 while their entries still appear. Clicking a slice
 * navigates to the matching grid/card via onNavigate(key).
 */
export function ChartPanel({ slices, onNavigate }: ChartPanelProps) {
  const data = useMemo(
    () => slices.map(s => ({ ...s, value: num(s.value) })),
    [slices],
  );
  const total = data.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="portal-chart-panel">
      <div style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" outerRadius="80%"
              onClick={(_, idx) => { const s = data[idx]; if (s && onNavigate) onNavigate(s.key); }}>
              {data.map((s, i) => (
                <Cell key={s.key} fill={COLORS[i % COLORS.length]} style={{ cursor: onNavigate ? 'pointer' : 'default' }} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <p className="text-muted mb-0">Total: {total.toLocaleString()}</p>
    </div>
  );
}

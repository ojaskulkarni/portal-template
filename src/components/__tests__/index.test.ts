import { describe, it, expect } from 'vitest';
import * as idx from '../index';

describe('components index', () => {
  it('exports all four public components', () => {
    expect(typeof idx.AskPanel).toBe('function');
    expect(typeof idx.ChartPanel).toBe('function');
    expect(typeof idx.DraggableCard).toBe('function');
    expect(typeof idx.ExportToolbar).toBe('function');
  });
});

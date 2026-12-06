import { describe, it, expect } from 'vitest';
import { formatMoney, formatDays, pluralise } from './format.js';

describe('format helpers', () => {
  it('formats compact money', () => {
    expect(formatMoney(1200000, { compact: true })).toBe('$1.2M');
    expect(formatMoney(950, { compact: true })).toBe('$950');
    expect(formatMoney(25000000, { compact: true })).toBe('$25M');
  });
  it('formats full money with separators', () => {
    expect(formatMoney(1234567)).toBe('$1,234,567');
  });
  it('words for days', () => {
    expect(formatDays(5)).toBe('5 days left');
    expect(formatDays(1)).toBe('1 day left');
    expect(formatDays(0)).toBe('Last day');
    expect(formatDays(-2)).toBe('Closed');
    expect(pluralise(3, 'step')).toBe('3 steps');
  });
});

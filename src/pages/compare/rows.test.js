// Tests for the Compare "best in row" logic.
import { describe, it, expect } from 'vitest';
import { bestFlags } from './rows.js';

describe('bestFlags', () => {
  it('marks the highest or lowest value', () => {
    expect(bestFlags([10, 30, 20], 'high')).toEqual([false, true, false]);
    expect(bestFlags([10, 30, 20], 'low')).toEqual([true, false, false]);
  });
  it('marks every tied best value', () => {
    expect(bestFlags([5, 5, 9], 'low')).toEqual([true, true, false]);
  });
  it('marks nothing when all values are equal or there is only one', () => {
    expect(bestFlags([4, 4, 4], 'high')).toEqual([false, false, false]);
    expect(bestFlags([4], 'high')).toEqual([false]);
  });
  it('ignores missing numbers', () => {
    expect(bestFlags([NaN, 3, 8], 'high')).toEqual([false, false, true]);
  });
});

// Tests for the globe colour scale and the rgba helper.
import { describe, it, expect } from 'vitest';
import { buildSteps, stepOf, legendRanges, rgba, quantile } from './colorScale.js';

describe('buildSteps', () => {
  it('returns three strictly increasing cut points', () => {
    const { cuts } = buildSteps([68, 40, 22, 9, 5, 3, 1, 1, 0, 0]);
    expect(cuts).toHaveLength(3);
    expect(cuts[0]).toBeGreaterThanOrEqual(1);
    expect(cuts[1]).toBeGreaterThan(cuts[0]);
    expect(cuts[2]).toBeGreaterThan(cuts[1]);
  });
  it('copes with identical counts and with no tenders at all', () => {
    const same = buildSteps([4, 4, 4, 4]).cuts;
    expect(same[1]).toBeGreaterThan(same[0]);
    expect(buildSteps([0, 0]).cuts).toEqual([1, 2, 3]);
  });
});

describe('stepOf', () => {
  const cuts = [2, 6, 20];
  it('maps zero to step 0 and counts to 1..4', () => {
    expect(stepOf(0, cuts)).toBe(0);
    expect(stepOf(1, cuts)).toBe(1);
    expect(stepOf(2, cuts)).toBe(1);
    expect(stepOf(3, cuts)).toBe(2);
    expect(stepOf(6, cuts)).toBe(2);
    expect(stepOf(7, cuts)).toBe(3);
    expect(stepOf(20, cuts)).toBe(3);
    expect(stepOf(21, cuts)).toBe(4);
  });
  it('is monotonic', () => {
    let last = 0;
    for (let n = 0; n < 100; n++) { const s = stepOf(n, cuts); expect(s).toBeGreaterThanOrEqual(last); last = s; }
  });
});

describe('legendRanges', () => {
  it('writes five readable ranges', () => {
    expect(legendRanges([1, 3, 9])).toEqual(['0', '1', '2–3', '4–9', '10+']);
  });
});

describe('rgba', () => {
  it('converts hex and rgb colours', () => {
    expect(rgba('#E8871E', 0.5)).toBe('rgba(232, 135, 30, 0.5)');
    expect(rgba('#fff', 1)).toBe('rgba(255, 255, 255, 1)');
    expect(rgba('rgb(1, 2, 3)', 0.2)).toBe('rgba(1, 2, 3, 0.2)');
  });
});

describe('quantile', () => {
  it('interpolates', () => { expect(quantile([0, 10], 0.5)).toBe(5); });
});

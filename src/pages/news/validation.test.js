// Tests for the policy validation checks.
import { describe, it, expect } from 'vitest';
import { validateEvent } from './validation.js';

const known = new Set(['CL-1', 'CL-2']);
const getClause = (id) => (known.has(id) ? { id } : null);
const base = { confidence: 'verified', source: { name: 'Gazette', url: 'https://example.org' }, effectiveInDays: -5, affectedClauseIds: ['CL-1'] };

describe('validateEvent', () => {
  it('passes a fully documented event', () => {
    const r = validateEvent(base, getClause);
    expect(r.verified).toBe(true);
    expect(r.checks.map((c) => c.pass)).toEqual([true, true, true]);
  });
  it('fails the source check when the item is only reported', () => {
    const r = validateEvent({ ...base, confidence: 'reported' }, getClause);
    expect(r.checks[0].pass).toBe(false);
    expect(r.verified).toBe(false);
  });
  it('fails when the date is missing', () => {
    expect(validateEvent({ ...base, effectiveInDays: undefined }, getClause).checks[1].pass).toBe(false);
  });
  it('fails when no rule is linked or a linked rule does not exist', () => {
    expect(validateEvent({ ...base, affectedClauseIds: [] }, getClause).checks[2].pass).toBe(false);
    expect(validateEvent({ ...base, affectedClauseIds: ['CL-1', 'CL-404'] }, getClause).checks[2].pass).toBe(false);
  });
});

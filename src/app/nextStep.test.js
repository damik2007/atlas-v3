import { describe, it, expect } from 'vitest';
import { recommendNext } from './nextStep.js';

describe('recommendNext', () => {
  it('home with untouched company asks to check company', () => {
    expect(recommendNext({ path: '/' }).to).toBe('/company');
  });
  it('unsaved tender page asks to save', () => {
    const r = recommendNext({ path: '/tender/TND-IN-0042', saved: [] });
    expect(r.saveId).toBe('TND-IN-0042');
    expect(r.to).toBe('/plan/TND-IN-0042');
  });
  it('saved tender page goes to eligibility', () => {
    expect(recommendNext({ path: '/tender/A', saved: ['A'] }).to).toBe('/eligibility/A');
  });
  it('saved page with two compared goes to compare', () => {
    expect(recommendNext({ path: '/saved', compare: ['a', 'b'] }).to).toBe('/compare?ids=a,b');
  });
});

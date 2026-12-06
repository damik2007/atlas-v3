import { describe, it, expect } from 'vitest';
import { validateCompany, strengthAxes, strengthSentence, avgTurnover } from './strength.js';

describe('Company strength & validation resilience', () => {
  it('validates safely with minimal or empty company draft without crashing', () => {
    const emptyDraft = {};
    const err = validateCompany(emptyDraft);
    expect(err).toBeDefined();
    expect(err.name).toBeDefined();
    expect(err.employees).toBeDefined();
    expect(err.y1).toBeDefined();
  });

  it('computes strengthAxes safely for empty company profile without throwing', () => {
    const emptyDraft = {};
    const axes = strengthAxes(emptyDraft);
    expect(axes).toHaveLength(5);
    axes.forEach(a => {
      expect(a.value).toBeGreaterThanOrEqual(0);
      expect(a.value).toBeLessThanOrEqual(1);
    });
    const sentence = strengthSentence(axes);
    expect(sentence).toBeDefined();
    expect(typeof sentence).toBe('string');
  });

  it('validates properly with a populated company profile', () => {
    const demo = {
      name: 'Nirmaan Digital Pvt Ltd',
      country: 'IN',
      yearsInBusiness: 5,
      employees: 25,
      turnoverUSD: { y1: 1000000, y2: 800000, y3: 600000 },
      netWorthUSD: 500000,
      bidCapacityUSD: 2000000,
      pastProjects: [{ valueUSD: 500000, year: 2024 }],
      sectors: ['it_software'],
      categories: ['services'],
      certifications: ['ISO9001'],
      localEntityIn: ['IN'],
      targetCountries: ['IN', 'AE'],
    };
    const err = validateCompany(demo);
    expect(Object.keys(err)).toHaveLength(0);
    expect(avgTurnover(demo.turnoverUSD)).toBe(800000);
    const axes = strengthAxes(demo);
    expect(axes).toHaveLength(5);
  });
});

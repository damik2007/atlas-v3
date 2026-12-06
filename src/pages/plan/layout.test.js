// Purpose: unit tests for layout maths, readiness, CSV and ICS helpers.
import { describe, it, expect } from 'vitest';
import { makeScale, placeLabels, layoutRoadmap } from './layout.js';
import { readiness } from './readiness.js';
import { toCsv } from './csv.js';
import { buildIcs, esc, fold } from './ics.js';

const d = (n) => new Date(2026, 0, 1 + n);
describe('date scale', () => { it('maps ends to range ends', () => { const x = makeScale(d(0), d(10), 100, 600); expect(x(d(0))).toBe(100); expect(x(d(10))).toBe(600); expect(x(d(5))).toBe(350); }); });
describe('label placement', () => {
  it('never overlaps on the same level, even for 30 tight labels', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, x: 100 + i * 8, text: `Step number ${i}` }));
    const out = placeLabels(items, { gap: 4 });
    for (const a of out) for (const b of out) if (a.id < b.id && a.level === b.level) expect(a.x1 + 4 <= b.x0 || b.x1 + 4 <= a.x0).toBe(true);
  });
  it('keeps boxes inside the page', () => { const o = placeLabels([{ id: 'a', x: 2, text: 'Long label here' }, { id: 'b', x: 498, text: 'Long label here' }], { minX: 0, maxX: 500 }); o.forEach((l) => { expect(l.x0).toBeGreaterThanOrEqual(0); expect(l.x1).toBeLessThanOrEqual(500.001); }); });
  it('truncates long text', () => { expect(placeLabels([{ id: 'a', x: 50, text: 'x'.repeat(40) }], { maxChars: 10 })[0].text).toHaveLength(10); });
});
describe('layoutRoadmap', () => {
  const steps = Array.from({ length: 24 }, (_, i) => ({ id: `s${i}`, title: `Step ${i}`, lane: ['legal', 'finance', 'tech', 'docs', 'submit'][i % 5], start: d(i), end: d(i + 2), dependsOn: i ? [`s${i - 1}`] : [], critical: i % 4 === 0 }));
  const L = layoutRoadmap(steps, { width: 900, today: d(0), deadline: d(30) });
  it('places every step and orders lanes top to bottom', () => { expect(Object.keys(L.stations)).toHaveLength(24); const ys = L.lanes.map((l) => l.y); expect([...ys].sort((a, b) => a - b)).toEqual(ys); });
  it('draws links only between lanes', () => { L.links.forEach((k) => expect(L.stations[k.from].lane).not.toBe(L.stations[k.to].lane)); });
  it('marks today left of the deadline and shades weekends', () => { expect(L.todayX).toBeLessThan(L.deadlineX); expect(L.weekends.length).toBeGreaterThan(5); });
});
describe('readiness', () => {
  it('averages three parts', () => expect(readiness({ eligibilityScore: 80, docsDone: 2, docsTotal: 4, feasible: true, daysShort: 0 })).toBe(77));
  it('penalises days short', () => expect(readiness({ eligibilityScore: 60, docsDone: 0, docsTotal: 0, feasible: false, daysShort: 3 })).toBe(77));
});
describe('csv', () => {
  it('quotes commas, quotes and newlines and adds BOM', () => { const c = toCsv(['a', 'b'], [['x,y', 'say "hi"'], ['l1\nl2', '']]); expect(c.startsWith('\uFEFF')).toBe(true); expect(c).toContain('"x,y","say ""hi"""'); expect(c).toContain('"l1\nl2",'); });
});
describe('ics', () => {
  it('escapes text', () => expect(esc('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne'));
  it('folds long lines at 75', () => fold('x'.repeat(200)).split('\r\n').forEach((l) => expect(l.length).toBeLessThanOrEqual(75)));
  it('uses CRLF, all-day dates and UTC stamp', () => { const s = buildIcs({ id: 'TND-1' }, [{ id: 'a', title: 'Do, it', detail: 'x', end: d(3) }], new Date(Date.UTC(2026, 0, 1, 10, 0, 0))); expect(s).toContain('DTSTAMP:20260101T100000Z'); expect(s).toContain('DTSTART;VALUE=DATE:20260104'); expect(s).toContain('DTEND;VALUE=DATE:20260105'); expect(s).toContain('SUMMARY:Do\\, it (TND-1)'); expect(s.split('\r\n').length).toBeGreaterThan(8); expect(/[^\r]\n/.test(s)).toBe(false); });
});

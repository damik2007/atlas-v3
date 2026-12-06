// Tests for the calendar file writer.
import { describe, it, expect } from 'vitest';
import { buildIcs, escapeText, foldLine, utcStamp, dateValue } from './ics.js';

const tender = {
  id: 'TND-IN-0001', title: 'Roads, bridges; and "more"\nsecond line', deadline: new Date(2026, 11, 31),
  buyer: { name: 'Ministry, of Works' }, valueUSD: 1234567, source: { name: 'Portal', url: 'https://example.org' },
};

describe('escapeText', () => {
  it('escapes backslash, semicolon, comma and newline', () => {
    expect(escapeText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne');
  });
});

describe('foldLine', () => {
  it('keeps short lines and folds long ones at 75 octets with CRLF + space', () => {
    expect(foldLine('short')).toBe('short');
    const folded = foldLine(`X:${'a'.repeat(200)}`);
    const parts = folded.split('\r\n');
    expect(parts.length).toBeGreaterThan(2);
    parts.forEach((p, i) => expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(i === 0 ? 75 : 75));
    expect(parts.slice(1).every((p) => p.startsWith(' '))).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe(`X:${'a'.repeat(200)}`);
  });
  it('never splits a multi-byte character', () => {
    const folded = foldLine(`X:${'é'.repeat(100)}`);
    expect(folded.replace(/\r\n /g, '')).toBe(`X:${'é'.repeat(100)}`);
  });
});

describe('utcStamp and dateValue', () => {
  it('formats UTC stamps and local dates', () => {
    expect(utcStamp(new Date(Date.UTC(2026, 0, 2, 3, 4, 5)))).toBe('20260102T030405Z');
    expect(dateValue(new Date(2026, 11, 31))).toBe('20261231');
  });
});

describe('buildIcs', () => {
  const text = buildIcs([tender], new Date(Date.UTC(2026, 0, 2, 3, 4, 5)));
  it('uses CRLF line endings only and ends with a CRLF', () => {
    expect(text.endsWith('\r\n')).toBe(true);
    expect(text.replace(/\r\n/g, '').includes('\n')).toBe(false);
  });
  it('has the calendar and event wrappers, UTC DTSTAMP and an all-day date', () => {
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(text).toContain('END:VCALENDAR\r\n');
    expect(text).toContain('DTSTAMP:20260102T030405Z');
    expect(text).toContain('DTSTART;VALUE=DATE:20261231');
    expect(text).toContain('DTEND;VALUE=DATE:20270101');
  });
  it('escapes text fields', () => {
    const unfolded = text.replace(/\r\n /g, '');
    expect(unfolded).toContain('SUMMARY:Deadline: Roads\\, bridges\\; and "more"\\nsecond line');
    expect(unfolded).toContain('Buyer: Ministry\\, of Works.');
  });
  it('writes one event per tender', () => {
    const two = buildIcs([tender, { ...tender, id: 'TND-IN-0002' }]);
    expect(two.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
});

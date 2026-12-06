// Purpose: RFC 5545 calendar file with all-day events for step due dates. Imports: date-fns/format only.
import { format, addDays } from 'date-fns';
/** Escapes TEXT values (backslash, semicolon, comma, newline). */
export const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Folds a line to 75 characters; continuation lines start with one space. */
export function fold(line) { const out = []; let rest = line; while (rest.length > 75) { out.push(rest.slice(0, 75)); rest = ' ' + rest.slice(75); } out.push(rest); return out.join('\r\n'); }
const ymd = (d) => format(d, 'yyyyMMdd');
const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/**
 * @param {{id:string,title:string}} tender @param {{id:string,title:string,detail:string,end:Date}[]} steps @param {Date} now
 * @returns {string}
 */
export function buildIcs(tender, steps, now = new Date()) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ATLAS//Plan//EN', 'CALSCALE:GREGORIAN'];
  steps.forEach((s) => L.push('BEGIN:VEVENT', `UID:${tender.id}-${s.id}@atlas.local`, `DTSTAMP:${utc(now)}`, `DTSTART;VALUE=DATE:${ymd(s.end)}`, `DTEND;VALUE=DATE:${ymd(addDays(s.end, 1))}`, `SUMMARY:${esc(`${s.title} (${tender.id})`)}`, `DESCRIPTION:${esc(s.detail)}`, 'END:VEVENT'));
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

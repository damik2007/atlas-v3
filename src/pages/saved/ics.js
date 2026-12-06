// ics.js: a tiny RFC 5545 calendar writer (no library). All-day events on each tender deadline, CRLF line endings,
// text escaped (backslash, semicolon, comma, newline), lines folded at 75 octets, DTSTAMP in UTC, a reminder one day before.

const pad = (n, w = 2) => String(n).padStart(w, '0');

/** Escape TEXT values per RFC 5545 section 3.3.11. @param {string} s @returns {string} */
export function escapeText(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Local calendar date as YYYYMMDD. @param {Date} d @returns {string} */
export function dateValue(d) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/** UTC timestamp as YYYYMMDDTHHMMSSZ. @param {Date} d @returns {string} */
export function utcStamp(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Fold one content line at 75 octets (UTF-8), continuing with CRLF + space, never splitting a character. @param {string} line @returns {string} */
export function foldLine(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/**
 * @param {{id:string,title:string,deadline:Date,buyer:{name:string},valueUSD:number,source:{name:string,url:string}}[]} tenders
 * @param {Date} [now] used only for DTSTAMP
 * @returns {string} the .ics text with CRLF line endings
 */
export function buildIcs(tenders, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ATLAS//Tender deadlines//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:ATLAS tender deadlines'];
  const stamp = utcStamp(now);
  tenders.forEach((t) => {
    const next = new Date(t.deadline.getFullYear(), t.deadline.getMonth(), t.deadline.getDate() + 1);
    const summary = `Deadline: ${t.title}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeText(t.id)}-deadline@atlas.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dateValue(t.deadline)}`,
      `DTEND;VALUE=DATE:${dateValue(next)}`,
      `SUMMARY:${escapeText(summary)}`,
      `DESCRIPTION:${escapeText(`Buyer: ${t.buyer.name}. Estimated value: $${Math.round(t.valueUSD).toLocaleString('en-US')}. Published on ${t.source.name}. Sample data for demonstration.`)}`,
      `URL:${t.source.url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`Tomorrow: ${summary}`)}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

/**
 * Download text as a file using a Blob link (no network).
 * @param {string} text @param {string} filename
 */
export function downloadIcs(text, filename = 'atlas-deadlines.ics') {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

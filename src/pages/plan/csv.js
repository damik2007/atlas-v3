// Purpose: tiny CSV writer. Proper quoting, CRLF rows, UTF-8 BOM so Excel opens it cleanly. Imports: nothing.
const q = (v) => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** @param {string[]} headers @param {any[][]} rows @returns {string} */
export function toCsv(headers, rows) { return '\uFEFF' + [headers, ...rows].map((r) => r.map(q).join(',')).join('\r\n') + '\r\n'; }

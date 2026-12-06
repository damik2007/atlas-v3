// Purpose: pure layout maths for the metro-line roadmap. No React, no DOM. Imports: d3-scale for the date scale.
import { scaleTime } from 'd3-scale';

export const LANES = ['legal', 'finance', 'tech', 'docs', 'submit'];
export const LANE_NAMES = { legal: 'Legal', finance: 'Finance', tech: 'Tech', docs: 'Docs', submit: 'Submit' };
const DAY = 864e5;

/** Maps a date to an x pixel between x0 and x1. @returns {(d:Date)=>number} */
export function makeScale(start, end, x0, x1) { const s = scaleTime().domain([start, end.getTime() === start.getTime() ? new Date(+end + DAY) : end]).range([x0, x1]); return (d) => s(d); }

/**
 * Greedy label placement. Items are sorted by x. Each label takes the first "level" (row above the lane line)
 * where its box does not touch a box already on that level. Boxes are kept inside [minX, maxX].
 * @param {{id:string,x:number,text:string}[]} items
 * @param {{charW?:number,maxChars?:number,gap?:number,minX?:number,maxX?:number}} o
 * @returns {{id:string,level:number,x0:number,x1:number,text:string}[]}
 */
export function placeLabels(items, { charW = 6.6, maxChars = 22, gap = 6, minX = 0, maxX = 1e9 } = {}) {
  const levels = []; const out = [];
  [...items].sort((a, b) => a.x - b.x || String(a.id).localeCompare(String(b.id))).forEach((it) => {
    const text = it.text.length > maxChars ? it.text.slice(0, maxChars - 1) + '…' : it.text;
    const w = text.length * charW; let x0 = Math.min(Math.max(it.x - w / 2, minX), Math.max(minX, maxX - w)); const x1 = x0 + w;
    let lv = 0; while ((levels[lv] || []).some((b) => x0 < b.x1 + gap && x1 + gap > b.x0)) lv++;
    (levels[lv] = levels[lv] || []).push({ x0, x1 }); out.push({ id: it.id, level: lv, x0, x1, text });
  });
  return out;
}

/**
 * Lays out the whole map. Station sits at the END of its step. A thick segment runs from step start to end.
 * Lane height grows with the number of label levels used by that lane.
 * @param {{id:string,title:string,lane:string,start:Date,end:Date,dependsOn:string[],critical:boolean}[]} steps
 * @param {{width:number,today:Date,deadline:Date,padL?:number,padR?:number,levelH?:number}} o
 */
export function layoutRoadmap(steps, { width, today, deadline, padL = 96, padR = 70, levelH = 18 }) {
  const x = makeScale(today, deadline, padL, width - padR);
  const top = 36; let y = top; const lanes = []; const stations = {};
  LANES.forEach((lane) => {
    const mine = steps.filter((s) => s.lane === lane); if (!mine.length) return;
    const labels = placeLabels(mine.map((s) => ({ id: s.id, x: x(s.end), text: s.title })), { minX: 8, maxX: width - 8 });
    const nLv = Math.max(...labels.map((l) => l.level)) + 1; const labelBand = nLv * levelH + 8; const lineY = y + labelBand;
    labels.forEach((l) => { const s = mine.find((m) => m.id === l.id); stations[l.id] = { id: l.id, lane, x: x(s.end), xStart: x(s.start), y: lineY, label: l.text, labelX: (l.x0 + l.x1) / 2, labelY: lineY - 12 - l.level * levelH, critical: s.critical, level: l.level }; });
    lanes.push({ lane, y: lineY, top: y, height: labelBand + 28 }); y = lineY + 28;
  });
  const links = [];
  steps.forEach((s) => s.dependsOn.forEach((d) => { const a = stations[d]; const b = stations[s.id]; if (a && b && a.lane !== b.lane) { const mid = Math.max(a.x, Math.min(b.xStart, b.x)); links.push({ from: d, to: s.id, d: `M${a.x},${a.y} H${mid} V${b.y}` }); } }));
  const weekends = []; const days = Math.ceil((deadline - today) / DAY);
  for (let i = 0; i <= days; i++) { const d = new Date(+today + i * DAY); const dow = d.getDay(); if (dow === 0 || dow === 6) weekends.push({ x: x(d), w: x(new Date(+d + DAY)) - x(d) }); }
  return { lanes, stations, links, weekends, todayX: x(today), deadlineX: x(deadline), height: y + 40, scale: x };
}

// useGlobeData: shared by the 3D globe, the flat map and GlobeHero.
// Loads the 50m country shapes once (dynamic import, cached), turns a list of tenders into per-country stats,
// the colour step for each country, small-country markers, top-12 labels and legend ranges. All memoised.
// Imports: topojson-client, d3-geo (area only), @data (countries).
import { useEffect, useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import { geoArea } from 'd3-geo';
import { countries } from '@data';
import { buildSteps, stepOf, legendRanges, SMALL_AREA_SR } from './colorScale.js';

let worldPromise = null;

export function loadWorld() {
  if (!worldPromise) {
    worldPromise = import('world-atlas/countries-110m.json').then((m) => {
      const topo = m.default || m;
      return feature(topo, topo.objects.countries).features.map((f) => ({
        ...f,
        numeric: f.id == null ? '' : String(f.id).padStart(3, '0'),
        area: geoArea(f),
      }));
    });
    worldPromise.catch(() => { worldPromise = null; });
  }
  return worldPromise;
}

export const preloadWorld = loadWorld;

/**
 * @param {object[]} tenders already-filtered tenders to count
 * @returns {{status:'loading'|'ready'|'error', features:object[], byCode:Map<string,object>, byNumeric:Map<string,object>,
 *   rows:object[], cuts:number[], legend:string[], small:object[], top:object[], retry:()=>void}}
 */
export function useGlobeData(tenders) {
  const [world, setWorld] = useState({ status: 'loading', features: [] });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    loadWorld().then(
      (features) => alive && setWorld({ status: 'ready', features }),
      () => alive && setWorld({ status: 'error', features: [] }),
    );
    return () => { alive = false; };
  }, [nonce]);

  const stats = useMemo(() => {
    const m = new Map();
    for (const t of tenders) {
      const s = m.get(t.country) || { count: 0, closing: 0, value: 0 };
      s.count += 1;
      if (t.daysToDeadline >= 1 && t.daysToDeadline <= 10) s.closing += 1;
      s.value += t.valueUSD;
      m.set(t.country, s);
    }
    return m;
  }, [tenders]);

  const cuts = useMemo(() => buildSteps([...stats.values()].map((s) => s.count)).cuts, [stats]);

  const { byCode, byNumeric, rows } = useMemo(() => {
    const code = new Map();
    const num = new Map();
    const list = countries.map((c) => {
      const s = stats.get(c.code) || { count: 0, closing: 0, value: 0 };
      const info = { code: c.code, numeric: c.numeric, name: c.name, lat: c.lat, lng: c.lng, count: s.count, closing: s.closing, value: s.value, step: stepOf(s.count, cuts) };
      code.set(c.code, info);
      num.set(c.numeric, info);
      return info;
    });
    list.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { byCode: code, byNumeric: num, rows: list };
  }, [stats, cuts]);

  const small = useMemo(() => {
    if (world.status !== 'ready') return [];
    const area = new Map(world.features.map((f) => [f.numeric, f.area]));
    return rows.filter((r) => r.count > 0 && !(area.get(r.numeric) >= SMALL_AREA_SR));
  }, [rows, world]);

  const top = useMemo(() => rows.filter((r) => r.count > 0).slice(0, 12).map((r) => ({ lat: r.lat, lng: r.lng, text: String(r.count), name: r.name })), [rows]);
  const legend = useMemo(() => legendRanges(cuts), [cuts]);

  return { status: world.status, features: world.features, byCode, byNumeric, rows, cuts, legend, small, top, retry: () => setNonce((n) => n + 1) };
}

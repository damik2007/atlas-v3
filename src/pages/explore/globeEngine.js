// globeEngine: thin imperative wrapper around globe.gl, shared by the interactive globe and GlobeHero.
// Colours come from CSS variables (passed in as `colors`), ocean is a flat sphere colour, no textures, no network.
// Filter changes only call update(), which swaps accessors; the scene is never rebuilt.
// Ring markers (ringsData) show small countries and policy changes; pickable point discs sit under the small-country
// rings because rings cannot receive pointer events. destroy() disposes the renderer and removes every listener.
import { rgba } from './colorScale.js';

const HOME = { lat: 22, lng: 40, altitude: 2.4 };
const noop = () => {};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** @returns {boolean} true when a WebGL context can be created */
export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

let globeLibPromise = null;

/**
 * Preload the 3D globe library in the background so canvas creation is instantaneous.
 * @returns {Promise<any>}
 */
export function preloadGlobeLib() {
  if (!globeLibPromise) {
    globeLibPromise = import('globe.gl');
    globeLibPromise.catch(() => { globeLibPromise = null; });
  }
  return globeLibPromise;
}

/**
 * @param {HTMLElement} el container with a real size
 * @param {{interactive?:boolean, reducedMotion?:boolean, onHover?:(code:string|null)=>void, onPick?:(code:string)=>void}} [opts]
 * @returns {Promise<{setFeatures:(f:object[])=>void, update:(d:object)=>void, zoomBy:(k:number)=>void, reset:()=>void, flyTo:(lat:number,lng:number,ms?:number)=>void, destroy:()=>void}>}
 */
export async function createGlobe(el, opts = {}) {
  const { interactive = true, reducedMotion = false, onHover = noop, onPick = noop, isCancelled = () => false } = opts;
  const { default: Globe } = await preloadGlobeLib();
  if (!el || isCancelled()) return null;
  const parent = el.parentElement;
  const initW = Math.round(parent?.clientWidth || el.clientWidth || 320);
  const initH = Math.round(el.clientHeight || parent?.clientHeight || 320);
  // rgba(0,0,0,0) is "no background", not a theme colour: the page background shows through.
  const g = Globe({
    animateIn: false,
    rendererConfig: {
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    },
  })(el)
    .width(initW)
    .height(initH)
    .backgroundColor('rgba(0,0,0,0)')
    .showGraticules(true)
    .showAtmosphere(true)
    .atmosphereAltitude(0.12)
    .polygonsTransitionDuration(interactive ? 150 : 0)
    .enablePointerInteraction(interactive);
  const renderer = g.renderer();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));

  // Pause render loop when document/tab is hidden
  const onVisibilityChange = () => {
    if (document.hidden) {
      g.pauseAnimation();
    } else {
      g.resumeAnimation();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const S = { colors: null, byNumeric: new Map(), byCode: new Map(), hover: null, top: [], destroyed: false };
  const infoOf = (f) => S.byNumeric.get(f.numeric);
  const stepOf = (f) => (infoOf(f) ? infoOf(f).step : 0);

  const controls = g.controls();
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 130;
  controls.maxDistance = 480;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 0.8;
  controls.autoRotate = !reducedMotion;
  if (!interactive) {
    controls.enableRotate = false;
    controls.enableZoom = false;
    controls.enablePan = false;
  }
  g.pointOfView(HOME, 0);

  let idleTimer = 0;
  const stopRotate = () => { clearTimeout(idleTimer); controls.autoRotate = false; };
  const scheduleResume = () => {
    clearTimeout(idleTimer);
    if (reducedMotion || !interactive) return;
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, 8000);
  };
  if (interactive) {
    controls.addEventListener('start', stopRotate);
    controls.addEventListener('end', scheduleResume);
  }

  function refreshPolygons() {
    const c = S.colors;
    if (!c) return;
    g.polygonCapColor((f) => c.map[stepOf(f)])
      .polygonSideColor(() => rgba(c.stroke, 0.55))
      .polygonStrokeColor((f) => (S.hover && S.hover === f.numeric ? c.accent : c.stroke))
      .polygonAltitude((f) => 0.004 + stepOf(f) * 0.004 + (S.hover && S.hover === f.numeric ? 0.02 : 0));
  }

  function refreshLabels() {
    const c = S.colors;
    if (!c || !interactive) return;
    const k = clamp(g.pointOfView().altitude * 0.55, 0.5, 1.6);
    g.labelsData(S.top).labelLat('lat').labelLng('lng').labelText('text')
      .labelSize(() => 0.45 + k * 0.35).labelColor(() => c.ink)
      .labelDotRadius(0).labelIncludeDot(false).labelAltitude(0.03).labelResolution(2);
  }

  let hoverRaf = 0;
  const setHover = (numeric, code) => {
    cancelAnimationFrame(hoverRaf);
    hoverRaf = requestAnimationFrame(() => {
      if (S.destroyed || S.hover === numeric) return;
      S.hover = numeric;
      refreshPolygons();
      el.style.cursor = numeric ? 'pointer' : 'grab';
      onHover(code);
    });
  };
  const pick = (code) => {
    const info = S.byCode.get(code);
    if (info && info.count > 0) onPick(code);
  };
  if (interactive) {
    g.onPolygonHover((f) => {
      const info = f && infoOf(f);
      if (info && info.count > 0) setHover(info.numeric, info.code); else setHover(null, null);
    });
    g.onPolygonClick((f) => { const i = infoOf(f); if (i) pick(i.code); });
    g.onPointHover((p) => (p ? setHover(p.numeric, p.code) : setHover(null, null)));
    g.onPointClick((p) => pick(p.code));
  }

  let lastBucket = -1;
  let zoomRaf = 0;
  const onControlsChange = () => {
    if (zoomRaf) return;
    zoomRaf = requestAnimationFrame(() => {
      zoomRaf = 0;
      const b = Math.round(g.pointOfView().altitude * 4);
      if (b !== lastBucket) { lastBucket = b; refreshLabels(); }
    });
  };
  if (interactive) controls.addEventListener('change', onControlsChange);

  const size = () => {
    const p = el.parentElement;
    const w = Math.round(p?.clientWidth || el.clientWidth || 0);
    const h = Math.round(el.clientHeight || p?.clientHeight || 0);
    if (w > 0 && h > 0) g.width(w).height(h);
  };
  const ro = new ResizeObserver(size);
  if (el.parentElement) ro.observe(el.parentElement);
  ro.observe(el);
  size();

  return {
    setFeatures(features) { g.polygonsData(features); refreshPolygons(); },
    update({ colors, byNumeric, byCode, markers = [], pins = [], top = [] }) {
      S.colors = colors; S.byNumeric = byNumeric; S.byCode = byCode; S.top = top;
      const mat = g.globeMaterial();
      // Flat ocean: lights cannot wash it out because the colour comes only from the emissive channel.
      mat.color.setRGB(0, 0, 0);
      if (mat.specular) mat.specular.setRGB(0, 0, 0);
      if (mat.emissive) { mat.emissive.set(colors.sea); mat.emissiveIntensity = 1; }
      mat.shininess = 0;
      g.atmosphereColor(colors.ink3);
      refreshPolygons();
      if (!interactive) return;
      const pinArr = Array.isArray(pins) ? pins : [];
      const markerArr = Array.isArray(markers) ? markers : [];
      const rings = [...pinArr.map((p) => ({ ...p, kind: 'policy' })), ...markerArr.map((m) => ({ ...m, kind: 'small' }))];
      g.ringsData(rings).ringLat('lat').ringLng('lng')
        .ringColor((d) => (t) => rgba(d.kind === 'policy' ? colors.accent : colors.ink, 1 - t))
        .ringMaxRadius((d) => (d.kind === 'policy' ? 4 : 2.5)).ringPropagationSpeed(2)
        .ringRepeatPeriod(reducedMotion ? 0 : 1600);
      g.pointsData(markers).pointLat('lat').pointLng('lng').pointRadius(0.7).pointAltitude(0.015)
        .pointColor(() => colors.map[4]).pointResolution(8).pointsMerge(false);
      refreshLabels();
    },
    zoomBy(k) { const pov = g.pointOfView(); stopRotate(); g.pointOfView({ ...pov, altitude: clamp(pov.altitude * k, 0.35, 3.8) }, 400); },
    reset() { g.pointOfView(HOME, 800); scheduleResume(); },
    flyTo(lat, lng, ms = 900) { stopRotate(); g.pointOfView({ lat, lng, altitude: 0.9 }, ms); },
    destroy() {
      S.destroyed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimeout(idleTimer);
      cancelAnimationFrame(hoverRaf);
      cancelAnimationFrame(zoomRaf);
      ro.disconnect();
      if (interactive) {
        controls.removeEventListener('start', stopRotate);
        controls.removeEventListener('end', scheduleResume);
        controls.removeEventListener('change', onControlsChange);
      }
      g.pauseAnimation();
      if (typeof g._destructor === 'function') g._destructor();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      if (renderer.domElement && el && el.contains(renderer.domElement)) {
        let node = renderer.domElement;
        while (node && node.parentElement !== el && node.parentElement) {
          node = node.parentElement;
        }
        if (node && node.parentElement === el) {
          el.removeChild(node);
        }
      }
    },
  };
}

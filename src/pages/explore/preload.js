// Preload 3D globe assets (engine, world vector boundaries, components) in the background.
import { preloadGlobeLib } from './globeEngine.js';
import { preloadWorld } from './useGlobeData.js';

let preloaded = false;

/** Preloads the 3D globe code and map geometries into the browser cache. */
export function preloadGlobeAssets() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  try {
    preloadGlobeLib();
    preloadWorld();
    import('./GlobeHero.jsx');
    import('./GlobeView.jsx');
  } catch {
    // Non-critical background optimization: ignore any cancellation
  }
}

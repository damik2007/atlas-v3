// Vite config for ATLAS
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const p = (s) => fileURLToPath(new URL(s, import.meta.url));

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@data': p('./src/data'),
      '@engine': p('./src/engine'),
      '@design/format': p('./src/design/format.js'),
      '@design': p('./src/design'),
      '@app': p('./src/app'),
      '@pages': p('./src/pages'),
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    minify: 'esbuild',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('src/data/generated/awards.json')) return 'data-awards';
          if (id.includes('src/data/generated/tenders.generated.json')) return 'data-tenders';
          if (id.includes('src/data/clauses.json')) return 'data-clauses';
          if (id.includes('src/data/policyEvents.json')) return 'data-policy';
          if (id.includes('world-atlas')) return 'geo-atlas';
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(globe\.gl|three|three-[^/]+|kapsule|accessor-fn|index-array-by|data-joint|lodash-es|tinycolor2|polished|preact|float-tooltip|frame-ticker|robust-predicates|earcut|h3-js|polytope-closest-point|point-in-polygon-hao)\//.test(id)) return 'vendor-globe';
          // let d3 chunk naturally
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});

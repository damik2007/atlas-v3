import { defineWorkspace } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const p = (s) => fileURLToPath(new URL(s, import.meta.url));

export default defineWorkspace([
  {
    extends: './vite.config.js',
    test: {
      name: 'app',
      include: ['src/**/*.test.js'],
      exclude: ['src/engine/__tests__/**'],
    },
  },
  {
    test: {
      name: 'engine',
      include: ['src/engine/__tests__/**/*.test.js'],
    },
    resolve: {
      alias: {
        '@data': p('./src/engine/__tests__/fixtures/index.js'),
        '@engine': p('./src/engine/index.js'),
      },
    },
  },
  {
    test: {
      name: 'server',
      include: ['server/__tests__/**/*.test.js'],
    },
    resolve: {
      alias: {
        '@data': p('./src/data/loader.js'),
        '@engine': p('./src/engine/index.js'),
      },
    },
  },
]);

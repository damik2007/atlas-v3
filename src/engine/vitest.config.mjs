// Standalone test config for Part 2 (run: npx vitest run --config src/engine/vitest.config.mjs).
// "@data" points at a private copy of the fixtures in __tests__/fixtures, so the tests keep working after the
// Assembler deletes src/_stubs and after real @data arrives. The engine code itself imports plain "@data",
// so in the app Part 3's alias gives it the real data with no change.
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  resolve: { alias: { '@data': fileURLToPath(new URL('./__tests__/fixtures/index.js', import.meta.url)), '@engine': fileURLToPath(new URL('./index.js', import.meta.url)) } },
  test: { include: ['src/engine/__tests__/**/*.test.js'] },
});

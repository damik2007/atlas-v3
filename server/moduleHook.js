// ESM resolution hook for plain Node execution of server/index.js
// Resolves @data and @engine aliases without CLI flags
import { pathToFileURL } from 'node:url';
import { resolve as pathResolve } from 'node:path';

const rootDir = process.cwd();
const dataUrl = pathToFileURL(pathResolve(rootDir, 'src/data/index.js')).href;
const engineUrl = pathToFileURL(pathResolve(rootDir, 'src/engine/index.js')).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@data') {
    return { url: dataUrl, shortCircuit: true };
  }
  if (specifier === '@engine') {
    return { url: engineUrl, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

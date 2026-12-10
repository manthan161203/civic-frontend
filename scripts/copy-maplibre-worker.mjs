/**
 * Copies MapLibre's web worker into an app's public/ folder, where the browser can fetch it.
 *
 *   node scripts/copy-maplibre-worker.mjs <public-directory>
 *
 * maplibre-gl 6 loads its worker from a file next to its own module. Bundled by Next or Metro,
 * that module is a hashed chunk and the worker is not beside it, so maps failed with "Worker
 * failed to load". Each app points MapLibre at /maplibre/maplibre-gl-worker.mjs instead. The
 * admin runs this before `next dev` and `next build`; mobile before `expo start` and export.
 */

import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const publicDirectory = process.argv[2];
if (!publicDirectory) {
  console.error('Usage: node scripts/copy-maplibre-worker.mjs <public-directory>');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const packageDirectory = dirname(require.resolve('maplibre-gl/package.json'));
const targetDirectory = join(resolve(publicDirectory), 'maplibre');

mkdirSync(targetDirectory, { recursive: true });
copyFileSync(join(packageDirectory, 'dist', 'maplibre-gl-worker.mjs'), join(targetDirectory, 'maplibre-gl-worker.mjs'));

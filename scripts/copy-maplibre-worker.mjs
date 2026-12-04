/**
 * Copies MapLibre's web worker into public/, where the browser can fetch it.
 *
 * maplibre-gl 6 loads its worker from a file next to its own module. In a Next build that
 * module is a hashed chunk in /_next/static/chunks/ and the worker is not there, so every map
 * failed with "Worker failed to load". src/components/map/CivicMap.tsx points MapLibre at the
 * copy this makes. Runs before `next dev` and `next build` (predev / prebuild).
 */

import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const packageDirectory = dirname(require.resolve('maplibre-gl/package.json'));
const source = join(packageDirectory, 'dist', 'maplibre-gl-worker.mjs');
const targetDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'maplibre');

mkdirSync(targetDirectory, { recursive: true });
copyFileSync(source, join(targetDirectory, 'maplibre-gl-worker.mjs'));

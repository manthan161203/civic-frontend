import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { withSentryConfig } from '@sentry/nextjs/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Hosts allowed to fetch `/_next/*` dev resources.
 *
 * Next 16 blocks those from any origin it was not told about. Opening the
 * console on a LAN address therefore serves the HTML but **not the client
 * bundle** — so React never hydrates, and the server-rendered "Loading…"
 * splash (AuthGuard's initial `isLoading: true`) stays on screen forever with
 * no error anywhere except one line in the dev server log.
 *
 * Development only; `next build` ignores this entirely.
 */
// Hostnames and glob patterns — NOT CIDR. `192.168.0.0/16` is accepted into
// the array and then matches nothing, which fails exactly like having no entry
// at all: a 403 on every `/_next/` asset and no clue why.
const devOrigins = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '192.168.*.*',
  '10.*.*.*',
  '172.16.*.*',
];

// Set ADMIN_DEV_ORIGIN in .env.local if your machine is on some other range.
if (process.env.ADMIN_DEV_ORIGIN) devOrigins.push(process.env.ADMIN_DEV_ORIGIN);

/**
 * Where issue and profile photos come from, for `next/image`: Cloudinary when
 * STORAGE_BACKEND=cloudinary, otherwise the API's own `/uploads`.
 */
function buildImageRemotePatterns() {
  const patterns = [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' }];
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  try {
    const { protocol, hostname, port } = new URL(apiUrl);
    patterns.push({ protocol: protocol.replace(':', ''), hostname, port, pathname: '/uploads/**' });
  } catch {
    // A malformed URL is reported by src/api/http.js; images then load from Cloudinary only.
  }
  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: devOrigins,
  images: { remotePatterns: buildImageRemotePatterns() },
  turbopack: {
    // Must match outputFileTracingRoot or Next warns and picks one — they
    // disagreed, which is the "Both ... are set" warning in the dev log.
    root: join(__dirname, '..'),
  },
  // The shared API types package lives outside this app's directory. Type
  // declarations are erased at build time, but `endpoint-access.js` and
  // `field-access.js` are real ESM modules the permission layer imports at
  // runtime, so Next has to transpile them like first-party source.
  transpilePackages: ['@civic/api-client', '@civic/api-types', '@civic/domain', '@civic/ui-tokens'],
  outputFileTracingRoot: join(__dirname, '..'),
};

/**
 * Sentry's build step. Source maps are uploaded only with SENTRY_AUTH_TOKEN (a secret, set in
 * the build environment, never in a file), so errors show the original code; without it the
 * build is unchanged apart from Sentry's own wiring. Sentry's build telemetry is off.
 */
const hasSentryUpload = Boolean(process.env.SENTRY_AUTH_TOKEN);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT || 'civic-admin',
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  // Reports go to this console's own /monitoring route, which forwards them to Sentry: content
  // blockers drop direct requests to sentry.io (seen in Chrome here, ERR_BLOCKED_BY_CLIENT).
  tunnelRoute: '/monitoring',
  sourcemaps: { disable: hasSentryUpload ? false : 'disable-upload' },
});

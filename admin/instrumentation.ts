// Runs once when Next's server starts (Next.js instrumentation convention).
export async function register() {
  const { initSentry } = await import('./src/lib/sentry');
  initSentry();
}

export { captureRequestError as onRequestError } from '@sentry/nextjs';

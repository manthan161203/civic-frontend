'use client';

import { useEffect } from 'react';
import { logger } from '../src/lib/logger';

/*
 * Replaces the root layout when the layout itself throws, so it renders its
 * own <html> and <body> and cannot rely on globals.css or the app fonts.
 * Inline styles keep it readable with nothing else loaded.
 */
export default function GlobalError({ error, unstable_retry: retry }) {
  useEffect(() => {
    logger.error('GlobalErrorBoundary', 'The console failed to render', error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <div role="alert" style={{ maxWidth: 420, textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 18 }}>The admin console could not load</h1>
          <p style={{ color: '#555', fontSize: 14 }}>The error has been logged. Try again in a moment.</p>
          <button type="button" onClick={() => retry()} style={{ marginTop: 12, padding: '8px 16px' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}

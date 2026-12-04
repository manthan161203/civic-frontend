'use client';

import { useEffect } from 'react';
import { logger } from '../src/lib/logger';

/*
 * Any page that throws while rendering lands here instead of on a blank
 * screen. The sidebar and header stay, because this boundary sits inside the
 * root layout; global-error.js covers a failure in the layout itself.
 */
export default function ErrorPage({ error, unstable_retry: retry }) {
  useEffect(() => {
    logger.error('ErrorBoundary', 'A page failed to render', error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto mt-16 max-w-md rounded-card border border-danger/30 bg-danger-soft px-6 py-10 text-center">
      <p className="text-sm font-semibold text-danger-strong">This page hit an unexpected error</p>
      <p className="mt-1 text-sm text-ink-muted">
        It has been logged. Try again, and if it keeps happening, tell the team what you were doing.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
      >
        Try again
      </button>
    </div>
  );
}

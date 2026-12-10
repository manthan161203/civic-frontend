'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { logger } from '@/lib/logger';
import Button from '@/components/ui/Button';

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
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div
        role="alert"
        className="w-full max-w-md rounded-sheet border border-border bg-surface px-8 py-10 text-center shadow-elevation-2"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-danger-soft text-danger">
          <TriangleAlert size={26} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-heading font-bold text-ink">This page ran into a problem</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          It has been logged. Try again, and if it keeps happening, tell the team what you were doing.
        </p>
        {error?.digest && (
          <p className="mt-3 font-mono text-caption text-ink-subtle">Reference: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button onClick={() => retry()}>Try again</Button>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-ink shadow-elevation-1 transition-colors hover:border-border-strong hover:bg-surface-alt"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

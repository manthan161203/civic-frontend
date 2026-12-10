'use client';

import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import './globals.css';
import { logger } from '../src/lib/logger';
import { THEME_BOOT_SCRIPT } from '../src/lib/theme';
import Button from '../src/components/ui/Button';

/*
 * Replaces the root layout when the layout itself throws, so it renders its
 * own <html> and <body>. Next does not carry the root layout's styles or theme
 * into this document, so it imports globals.css itself and runs the same theme
 * boot script; it uses no providers, only the plain Button primitive. The
 * dashboard link is an <a>, not next/link, so it reloads the whole app.
 */
export default function GlobalError({ error, unstable_retry: retry }) {
  useEffect(() => {
    logger.error('GlobalErrorBoundary', 'The console failed to render', error);
  }, [error]);

  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <title>Civic Seva Admin: something went wrong</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex h-full items-center justify-center bg-canvas px-4 font-sans text-ink antialiased">
        <div
          role="alert"
          className="w-full max-w-md rounded-sheet border border-border bg-surface px-8 py-10 text-center shadow-elevation-2"
        >
          <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-danger-soft text-danger">
            <TriangleAlert size={26} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-heading font-bold">The admin console could not load</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            The error has been logged. Try again in a moment.
          </p>
          {error?.digest && (
            <p className="mt-3 font-mono text-caption text-ink-subtle">Reference: {error.digest}</p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => retry()}>Try again</Button>
            <a
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-ink shadow-elevation-1 transition-colors hover:border-border-strong hover:bg-surface-alt"
            >
              Go to dashboard
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

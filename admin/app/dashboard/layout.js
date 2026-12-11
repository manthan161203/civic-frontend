'use client';
import { useEffect, useState, ViewTransition } from 'react';
import Link from 'next/link';
import { ArrowRight, Siren } from 'lucide-react';
import { humanise } from '@civic/domain';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import CommandPalette from '@/components/layout/CommandPalette';
import IconButton from '@/components/ui/IconButton';
import { mapApi } from '@/features/map/map.api';
import { logger } from '@/lib/logger';

const SOS_POLL_MS = 15000;

function SOSBanner() {
  const [sosIssues, setSosIssues] = useState([]);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fetchSOS = async () => {
      try {
        setSosIssues(await mapApi.listActiveSos());
      } catch (err) {
        // Was `catch {}`. This poll drives the SOS banner — the one thing on
        // screen that must not fail quietly, because its absence reads as
        // "no emergencies" rather than "the check is broken".
        logger.error('SOSBanner', 'Active SOS poll failed', err);
      }
    };
    fetchSOS();
    const interval = setInterval(fetchSOS, SOS_POLL_MS);
    return () => clearInterval(interval);
  }, []);

  if (!sosIssues.length || !visible) return null;

  const [latest, ...others] = sosIssues;

  return (
    <div
      role="alert"
      className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[18px] border border-danger/30 bg-danger-soft px-4 py-3 text-sm"
    >
      {/* A pulsing dot, not a pulsing banner: it draws the eye without making the text hard to read. */}
      <span aria-hidden="true" className="relative flex size-2.5 shrink-0">
        <span className="absolute inline-flex size-full rounded-full bg-danger opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
      </span>
      <Siren size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-danger" />
      <b className="text-danger">
        SOS · {humanise(latest.issue_type ?? 'emergency')}
      </b>
      <span className="text-ink-muted">
        {latest.ward || 'Unknown ward'} · reported {latest.minutes_ago} min ago
      </span>
      {others.length > 0 && (
        <span className="flex flex-wrap gap-1.5">
          {others.slice(0, 4).map((sos) => (
            <Link
              key={sos.id}
              href={`/dashboard/issues?search=${encodeURIComponent(sos.id_short)}`}
              className="whitespace-nowrap rounded-full border border-danger/30 bg-surface px-2.5 py-0.5 text-caption font-semibold text-danger hover:border-danger"
            >
              {humanise(sos.issue_type ?? 'emergency')} · {sos.ward || 'Unknown ward'} ({sos.minutes_ago} min)
            </Link>
          ))}
        </span>
      )}
      <Link
        href={`/dashboard/issues?search=${encodeURIComponent(latest.id_short)}`}
        className="ml-auto inline-flex items-center gap-1 whitespace-nowrap font-bold text-danger hover:underline"
      >
        {sosIssues.length === 1 ? 'Dispatch now' : `Open all ${sosIssues.length} SOS`}
        <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
      </Link>
      <IconButton icon="close" label="Dismiss SOS alert" size="sm" tone="danger" onClick={() => setVisible(false)} />
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-control bg-surface px-4 py-2 text-sm font-semibold text-primary shadow-elevation-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      {/* The shell is exactly the window's height and clips, so only the content pane scrolls.
          Before, a focused row far down the page (or an off-screen sr-only control, which is
          positioned against the page, not the scroller) made the whole document scroll and
          left the sidebar and content cut off above blank space. */}
      <div className="flex h-dvh overflow-clip">
        <Sidebar />
        {/* The page scrolls under the sticky glass header, so the header is inside the scroller.
            `relative` makes the scroller the containing block of absolutely positioned
            descendants, so they scroll and clip with it instead of stretching the document. */}
        <div className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 outline-none md:px-7">
            <SOSBanner />
            <ViewTransition default="page-content">{children}</ViewTransition>
          </main>
        </div>
      </div>
      <CommandPalette />
    </>
  );
}

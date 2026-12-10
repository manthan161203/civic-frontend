'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CivicMap, MapMarker, MapPopup, useCivicMap } from '@/components/map/CivicMap';
import { useQuery } from '@tanstack/react-query';

import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { qk } from '@/api/queryKeys';
import { elapsed } from '@/lib/relativeTime';

import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Toolbar from '@/components/ui/Toolbar';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorPanel } from '@/components/ui/AsyncBoundary';
import Spinner from '@/components/ui/Spinner';
import Avatar from '@/components/ui/Avatar';
import SegmentedControl from '@/components/ui/SegmentedControl';

const PRESENCE_OPTIONS = [
  { value: 'online', label: 'Online now' },
  { value: 'all', label: 'Everyone' },
];

/** Centre of Gujarat — the fallback view before any worker has reported a fix. */
const DEFAULT_CENTER = { lat: 22.2587, lng: 71.1924 };

/**
 * Fit the viewport to the markers, once per change in how many there are.
 *
 * Refitting on every poll would yank the map out from under an admin who has
 * panned somewhere deliberately, so the count is the trigger rather than the
 * positions themselves.
 */
function FitBounds({ positions }) {
  const map = useCivicMap();
  const previousCount = useRef(0);

  useEffect(() => {
    if (!map.isReady || !positions.length) return;
    if (positions.length === previousCount.current) return;
    previousCount.current = positions.length;
    map.fitToPoints(positions, 50);
  }, [map, positions]);

  return null;
}

/**
 * Where workers are right now.
 *
 * ── Why the timestamp is on every marker ─────────────────────────────────────
 *
 * A worker's position is one mutable point, not a track. The app updates it
 * while the worker has it open; when they close it, the last fix stays in the
 * row forever. Without an age beside it, a dot from six hours ago reads exactly
 * like presence — which is how you dispatch someone who went home at four.
 */
export default function WorkerMapTab() {
  const [onlineOnly, setOnlineOnly] = useState(true);
  const [selected, setSelected] = useState(null);

  const locationsQuery = useQuery({
    queryKey: [...qk.workers.locations(), onlineOnly],
    queryFn: ({ signal }) =>
      adminWorkersApi.listLocations(onlineOnly, { signal }),
    // Positions go stale quickly, and Query pauses this while the tab is
    // hidden — which the old hand-rolled loader could not do.
    refetchInterval: 60_000,
  });

  const workers = useMemo(
    () => (locationsQuery.data ?? []).filter((w) => w.latitude && w.longitude),
    [locationsQuery.data],
  );

  const positions = useMemo(
    () => workers.map((w) => ({ lat: w.latitude, lng: w.longitude })),
    [workers],
  );

  const withoutFix = (locationsQuery.data?.length ?? 0) - workers.length;

  if (locationsQuery.error) {
    return <ErrorPanel error={locationsQuery.error} onRetry={locationsQuery.refetch} />;
  }

  return (
    <div className="space-y-3">
      <Toolbar>
        <SegmentedControl
          label="Which workers to show"
          options={PRESENCE_OPTIONS}
          value={onlineOnly ? 'online' : 'all'}
          onChange={(value) => setOnlineOnly(value === 'online')}
        />

        <div className="flex-1" />

        {locationsQuery.isFetching && <Spinner size="sm" label="Refreshing positions" />}

        <span className="tabular text-label font-normal text-ink-subtle">
          {workers.length} on the map
          {withoutFix > 0 && (
            <span className="text-ink-subtle"> · {withoutFix} with no position</span>
          )}
        </span>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => locationsQuery.refetch()}
          disabled={locationsQuery.isFetching}
        >
          Refresh
        </Button>
      </Toolbar>

      {!locationsQuery.isPending && workers.length === 0 ? (
        <Card>
          <EmptyState
            icon="mapPin"
            title={onlineOnly ? 'Nobody is online right now' : 'No positions reported'}
            description="Positions come from the worker app while it is open. They stop updating when it is closed."
            action={
              onlineOnly ? (
                <Button size="sm" variant="secondary" onClick={() => setOnlineOnly(false)}>
                  Include offline workers
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div
          className="overflow-hidden rounded-card border border-border shadow-elevation-1"
          style={{ height: 'calc(100vh - 17rem)' }}
        >
          <CivicMap defaultCenter={DEFAULT_CENTER} defaultZoom={7}>
            {workers.map((w) => (
              <MapMarker
                key={w.id ?? `${w.latitude},${w.longitude}`}
                position={{ lat: w.latitude, lng: w.longitude }}
                onClick={() => setSelected(w)}
                title={w.name}
              >
                <span
                  className={`block size-4 rounded-full border-[3px] border-surface shadow-elevation-2 ${
                    w.is_online ? 'bg-success' : 'bg-neutral'
                  }`}
                />
              </MapMarker>
            ))}

            {selected && (
              <MapPopup
                position={{ lat: selected.latitude, lng: selected.longitude }}
                onClose={() => setSelected(null)}
              >
                <div className="min-w-48 space-y-2 p-0.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      name={selected.name}
                      size="sm"
                      status={selected.is_online ? 'online' : 'offline'}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{selected.name}</p>
                      <p className="truncate text-caption text-ink-subtle">
                        {[selected.ward, selected.department].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={selected.is_online ? 'success' : 'neutral'} dot>
                      {selected.is_online ? 'Online' : 'Offline'}
                    </Badge>
                    {selected.location_updated_at && (
                      <span className="text-caption text-ink-subtle">
                        Position {elapsed(selected.location_updated_at)} old
                      </span>
                    )}
                  </div>
                </div>
              </MapPopup>
            )}

            <FitBounds positions={positions} />
          </CivicMap>
        </div>
      )}
    </div>
  );
}

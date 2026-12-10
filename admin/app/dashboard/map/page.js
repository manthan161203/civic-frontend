'use client';
import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { ISSUE_TYPES, getIssueTypeLabel } from '@civic/domain';
import { Clock, LocateFixed, MapPin, Pause, Phone, Play, RefreshCw, Siren } from 'lucide-react';
import { CivicMap, MapMarker, MapPopup, useCivicMap } from '@/components/map/CivicMap';
import { issueTypeColor } from '@/lib/chartColors';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { mapApi } from '@/features/map/map.api';
import { logger } from '@/lib/logger';
import { getErrorMessage } from '@civic/api-client';
import { useUiStore } from '@/store/uiStore';
import Spinner from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import Avatar from '@/components/ui/Avatar';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { FilterSelect } from '@/components/ui/Toolbar';
import { CONTROL_CLASSES, borderClass } from '@/components/ui/Field';

const USER_LOCATION_ZOOM = 13;
const FOCUS_ZOOM = 14;
const ATTENTION_LIST_SIZE = 6;

const VIEW_OPTIONS = [
  { value: 'issues', label: 'Heatmap' },
  { value: 'workers', label: 'Workers' },
  { value: 'timemachine', label: 'Time machine' },
];

/** Heatmap `weight` is the severity: 3 high, 2 medium, 1 low. Marker size follows it. */
const SEVERITY = {
  3: { label: 'High', tone: 'danger', sizeClass: 'size-5' },
  2: { label: 'Medium', tone: 'warning', sizeClass: 'size-4' },
  1: { label: 'Low', tone: 'success', sizeClass: 'size-3' },
};

function severityOf(point) {
  return SEVERITY[point.weight] ?? SEVERITY[1];
}

/** The glass card the floating controls, legend and side panel sit on. */
const GLASS_CARD = 'rounded-card border border-border bg-surface/90 shadow-elevation-2 backdrop-blur-md';

// ── Issue markers layer ────────────────────────────────────────────────────────
function IssueMarkers({ points, selected, onSelect }) {
  return (
    <>
      {points.map((p, i) => {
        const toggle = () => onSelect(selected?.id === p.id ? null : p);
        if (p.is_sos) {
          return (
            <MapMarker key={`sos-${i}`} position={{ lat: p.lat, lng: p.lng }} onClick={toggle} title="SOS">
              {/* The ring pulses, not the marker, and only when motion is welcome. */}
              <span className="relative flex size-7 cursor-pointer items-center justify-center">
                <span className="absolute inline-flex size-full rounded-full bg-danger opacity-50 motion-safe:animate-ping" />
                <span className="relative flex size-7 items-center justify-center rounded-full border-2 border-surface bg-danger text-on-solid shadow-elevation-2">
                  <Siren size={14} strokeWidth={2.25} aria-hidden="true" />
                </span>
              </span>
            </MapMarker>
          );
        }

        return (
          <MapMarker
            key={`issue-${i}`}
            position={{ lat: p.lat, lng: p.lng }}
            onClick={toggle}
            title={getIssueTypeLabel(p.issue_type)}
          >
            <span
              className={`block cursor-pointer rounded-full border-[2.5px] border-surface shadow-elevation-2 transition-transform duration-[var(--duration-short-3)] hover:scale-125 ${
                severityOf(p).sizeClass
              }`}
              style={{ backgroundColor: issueTypeColor(p.issue_type) }}
            />
          </MapMarker>
        );
      })}
      {selected && (
        <MapPopup position={{ lat: selected.lat, lng: selected.lng }} onClose={() => onSelect(null)}>
          <div className="w-56 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: selected.is_sos ? 'var(--color-danger)' : issueTypeColor(selected.issue_type) }}
                />
                <span className="truncate text-sm font-bold text-ink">{getIssueTypeLabel(selected.issue_type)}</span>
              </span>
              {selected.is_sos && <StatusBadge kind="issueFlag" value="sos" appearance="solid" />}
            </div>
            {selected.description && (
              <p className="text-caption font-normal leading-relaxed text-ink-muted">
                {selected.description.slice(0, 100)}{selected.description.length > 100 ? '…' : ''}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge kind="issueStatus" value={selected.status || 'open'} />
              <Badge tone={severityOf(selected).tone}>{severityOf(selected).label} severity</Badge>
            </div>
            {selected.address && (
              <p className="flex items-start gap-1.5 text-caption font-normal text-ink-muted">
                <MapPin size={13} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
                <span>{selected.address}</span>
              </p>
            )}
            {selected.ward_name && (
              <p className="text-caption font-normal text-ink-subtle">
                Ward <span className="font-semibold text-ink-muted">{selected.ward_name}</span>
              </p>
            )}
          </div>
        </MapPopup>
      )}
    </>
  );
}

// ── Worker markers layer ───────────────────────────────────────────────────────
function WorkerMarkers({ workers, selected, onSelect }) {
  return (
    <>
      {workers.map((w, i) => (
        <MapMarker
          key={w.id != null ? `worker-${w.id}` : `worker-idx-${i}`}
          position={{ lat: w.latitude, lng: w.longitude }}
          onClick={() => onSelect(selected?.id === w.id ? null : w)}
          title={w.name}
        >
          <span className="block cursor-pointer rounded-full shadow-elevation-2 ring-[3px] ring-surface">
            <Avatar
              name={w.name}
              size="sm"
              tone={w.is_online ? 'brand' : 'muted'}
              status={w.is_online ? 'online' : 'offline'}
              className="!rounded-full"
            />
          </span>
        </MapMarker>
      ))}
      {selected && (
        <MapPopup
          position={{ lat: selected.latitude, lng: selected.longitude }}
          onClose={() => onSelect(null)}
        >
          <div className="w-52 space-y-2">
            <div className="flex items-center gap-2.5">
              <Avatar name={selected.name} size="sm" tone={selected.is_online ? 'brand' : 'muted'} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{selected.name}</p>
                <p className={`text-caption ${selected.is_online ? 'text-success' : 'text-ink-subtle'}`}>
                  {selected.is_online ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>
            <div className="space-y-1 text-caption font-normal text-ink-muted">
              {selected.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone size={13} strokeWidth={2} aria-hidden="true" />
                  {selected.phone}
                </p>
              )}
              {selected.department && <p className="capitalize">{selected.department}</p>}
              {selected.ward && (
                <p className="flex items-center gap-1.5">
                  <MapPin size={13} strokeWidth={2} aria-hidden="true" />
                  {selected.ward}
                </p>
              )}
              {selected.location_updated_at && (
                <p className="flex items-center gap-1.5">
                  <Clock size={13} strokeWidth={2} aria-hidden="true" />
                  Updated {new Date(selected.location_updated_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>
          </div>
        </MapPopup>
      )}
    </>
  );
}

/** Flies to ``position`` whenever it changes (a pick from the side panel). */
function FocusOn({ position }) {
  const map = useCivicMap();
  const lat = position?.lat;
  const lng = position?.lng;
  useEffect(() => {
    if (!map.isReady || lat == null || lng == null) return;
    map.panTo({ lat, lng }, FOCUS_ZOOM);
  }, [map, lat, lng]);
  return null;
}

/** Counts per key, largest first. */
function countBy(items, readKey) {
  const counts = new Map();
  for (const entry of items) {
    const key = readKey(entry);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].sort((first, second) => second[1] - first[1]);
}

function PanelStat({ label, value, tone }) {
  const tones = {
    danger: 'bg-danger-soft text-danger',
    warning: 'bg-warning-soft text-warning',
    primary: 'bg-primary-soft text-primary',
    success: 'bg-success-soft text-success',
  };
  return (
    <div className={`rounded-control px-3 py-2 ${tones[tone]}`}>
      <p className="tabular text-heading font-extrabold leading-tight">{value.toLocaleString()}</p>
      <p className="text-[11px] font-semibold">{label}</p>
    </div>
  );
}

// ── Pan to user location ───────────────────────────────────────────────────────
function PanToUser({ trigger }) {
  const map = useCivicMap();
  useEffect(() => {
    if (!map.isReady || !trigger || !navigator?.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => map.panTo({ lat: pos.coords.latitude, lng: pos.coords.longitude }, USER_LOCATION_ZOOM),
      () => {},
      { timeout: 8000, maximumAge: 30000 },
    );
  }, [map, trigger]);
  return null;
}

// ── Fit bounds on first load only ─────────────────────────────────────────────
function FitBoundsOnce({ positions, viewKey }) {
  const map = useCivicMap();
  const fittedKey = useRef(null);

  useEffect(() => {
    if (!map.isReady || !positions.length) return;
    if (fittedKey.current === viewKey) return; // don't refit when filter changes
    fittedKey.current = viewKey;
    map.fitToPoints(positions, 60);
  }, [map, positions, viewKey]);

  return null;
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function MapPage() {
  const addToast = useUiStore((state) => state.addToast);
  const [view, setView] = useState('issues');
  const [typeFilter, setTypeFilter] = useState('');
  const [sosOnly, setSosOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(true);
  const [loading, setLoading] = useState(false);
  const [issuePoints, setIssuePoints] = useState([]);
  const [workerPoints, setWorkerPoints] = useState([]);
  const [locateTrigger, setLocateTrigger] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const autoRefreshRef = useRef(null);

  // Time Machine state
  const [tmSnapshots, setTmSnapshots] = useState([]);
  const [tmIndex, setTmIndex] = useState(0);
  const [tmStartDate, setTmStartDate] = useState('');
  const [tmEndDate, setTmEndDate] = useState('');
  const [tmPlaying, setTmPlaying] = useState(false);
  const tmIntervalRef = useRef(null);

  // The marker whose popup is open. Held here so the side panel can open one too.
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);
  // Where the side panel last asked the map to fly; a click on a marker does not move the map.
  const [focusTarget, setFocusTarget] = useState(null);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const { points: allPoints } = await mapApi.getHeatmap(typeFilter || undefined);
      let points = allPoints.filter((p) => p.lat && p.lng);
      if (sosOnly) {
        points = points.filter((p) => p.is_sos);
      }
      setIssuePoints(points);
      setLastRefreshed(new Date());
    } catch (err) {
      // Was `catch {}` — a failed heatmap fetch left the previous points on the
      // map with a stale "last refreshed" time and no indication anything
      // had gone wrong.
      logger.error('Map', 'Heatmap fetch failed', err);
      addToast(getErrorMessage(err, 'Could not refresh the heatmap'), 'error');
    }
    setLoading(false);
  }, [typeFilter, sosOnly, addToast]);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const locations = await adminWorkersApi.listLocations(onlineOnly);
      setWorkerPoints(locations.filter((w) => w.latitude && w.longitude));
      setLastRefreshed(new Date());
    } catch (err) {
      logger.error('Map', 'Worker locations fetch failed', err);
      addToast(getErrorMessage(err, 'Could not refresh worker locations'), 'error');
    }
    setLoading(false);
  }, [onlineOnly, addToast]);

  useEffect(() => {
    if (view === 'issues') fetchIssues();
    else if (view === 'workers') fetchWorkers();
  }, [view, fetchIssues, fetchWorkers]);

  // Time Machine fetch
  const fetchTimeMachine = useCallback(async () => {
    if (!tmStartDate || !tmEndDate) return;
    setLoading(true);
    try {
      const { snapshots } = await mapApi.getTimeMachine({
        start_date: tmStartDate,
        end_date: tmEndDate,
        interval_days: 1,
        ...(typeFilter && { issue_type: typeFilter }),
      });
      setTmSnapshots(snapshots);
      setTmIndex(0);
      setLastRefreshed(new Date());
    } catch (e) {
      /*
       * Was `catch {}`, and this one was genuinely misleading: the previous
       * date range's snapshots stayed on the map with the *new* dates showing
       * in the controls above them. The map looked like it had answered the
       * question it was asked.
       */
      logger.error('Map', 'Time-machine snapshots failed to load', e);
      setTmSnapshots([]);
      addToast(getErrorMessage(e, 'Could not load history for that date range.'), 'error');
    }
    setLoading(false);
  }, [tmStartDate, tmEndDate, typeFilter, addToast]);

  useEffect(() => {
    if (view === 'timemachine') fetchTimeMachine();
  }, [view, fetchTimeMachine]);

  // Time Machine playback
  useEffect(() => {
    clearInterval(tmIntervalRef.current);
    if (tmPlaying && tmSnapshots.length > 1) {
      tmIntervalRef.current = setInterval(() => {
        setTmIndex((i) => {
          if (i >= tmSnapshots.length - 1) {
            setTmPlaying(false);
            return i;
          }
          return i + 1;
        });
      }, 800);
    }
    return () => clearInterval(tmIntervalRef.current);
  }, [tmPlaying, tmSnapshots.length]);

  // Set default time machine dates (last 14 days)
  useEffect(() => {
    if (!tmStartDate) {
      const end = new Date();
      const start = new Date(end);
      start.setDate(start.getDate() - 14);
      setTmStartDate(start.toISOString().split('T')[0]);
      setTmEndDate(end.toISOString().split('T')[0]);
    }
  }, [tmStartDate]);

  const tmCurrentPoints = tmSnapshots[tmIndex]?.points || [];

  // Auto-refresh every 30s for workers
  useEffect(() => {
    clearInterval(autoRefreshRef.current);
    if (autoRefresh && view === 'workers') {
      autoRefreshRef.current = setInterval(fetchWorkers, 30000);
    }
    return () => clearInterval(autoRefreshRef.current);
  }, [autoRefresh, view, fetchWorkers]);

  const handleRefresh = () => {
    if (view === 'issues') fetchIssues();
    else fetchWorkers();
  };

  const positions =
    view === 'issues'
      ? issuePoints.map((p) => ({ lat: p.lat, lng: p.lng }))
      : view === 'workers'
      ? workerPoints.map((w) => ({ lat: w.latitude, lng: w.longitude }))
      : tmCurrentPoints.map((p) => ({ lat: p.lat, lng: p.lng }));

  const onlineCount = workerPoints.filter((w) => w.is_online).length;

  const typeCounts = useMemo(() => countBy(issuePoints, (p) => (p.is_sos ? null : p.issue_type)), [issuePoints]);
  const sosCount = issuePoints.filter((p) => p.is_sos).length;
  const highCount = issuePoints.filter((p) => !p.is_sos && p.weight === 3).length;
  const busiestWards = useMemo(() => countBy(issuePoints, (p) => p.ward_name).slice(0, 3), [issuePoints]);
  // SOS first, then high severity: what an operator would look at next.
  const needsAttention = useMemo(
    () =>
      issuePoints
        .filter((p) => p.is_sos || p.weight === 3)
        .sort((first, second) => Number(second.is_sos) - Number(first.is_sos))
        .slice(0, ATTENTION_LIST_SIZE),
    [issuePoints],
  );
  const workersByPresence = useMemo(
    () => [...workerPoints].sort((first, second) => Number(second.is_online) - Number(first.is_online)),
    [workerPoints],
  );

  const changeView = (next) => {
    setSelectedIssue(null);
    setSelectedWorker(null);
    setFocusTarget(null);
    setView(next);
  };

  return (
    <div className="relative h-[calc(100dvh-68px-3rem)] min-h-[560px] overflow-hidden rounded-sheet border border-border bg-surface-alt shadow-elevation-1">
      {/* Zoom buttons bottom left: the side panel covers the right of the map. */}
      <CivicMap defaultCenter={{ lat: 22.2587, lng: 71.1924 }} defaultZoom={7} controlsPosition="bottom-left">
        {view === 'issues' && (
          <IssueMarkers points={issuePoints} selected={selectedIssue} onSelect={setSelectedIssue} />
        )}
        {view === 'workers' && (
          <WorkerMarkers workers={workerPoints} selected={selectedWorker} onSelect={setSelectedWorker} />
        )}
        {view === 'timemachine' && (
          <IssueMarkers points={tmCurrentPoints} selected={selectedIssue} onSelect={setSelectedIssue} />
        )}
        <FitBoundsOnce positions={positions} viewKey={view} />
        <PanToUser trigger={locateTrigger} />
        <FocusOn position={focusTarget} />
      </CivicMap>

      {/* Floating controls */}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex flex-wrap items-start gap-2.5 lg:right-[400px]">
        <div className={`pointer-events-auto flex flex-wrap items-center gap-2.5 p-2 ${GLASS_CARD}`}>
          <SegmentedControl label="Map view" options={VIEW_OPTIONS} value={view} onChange={changeView} />

          {view === 'issues' && (
            <>
              <FilterSelect
                value={typeFilter}
                onChange={setTypeFilter}
                options={ISSUE_TYPES.map((type) => ({ value: type, label: getIssueTypeLabel(type) }))}
                placeholder="All issue types"
                label="Filter by issue type"
              />
              <Button
                size="sm"
                variant="secondary"
                tone={sosOnly ? 'danger' : undefined}
                aria-pressed={sosOnly}
                leadingIcon={<Siren size={15} strokeWidth={2} aria-hidden="true" />}
                onClick={() => setSosOnly(!sosOnly)}
              >
                SOS only
              </Button>
            </>
          )}

          {view === 'workers' && (
            <>
              <Button size="sm" variant="secondary" aria-pressed={onlineOnly} onClick={() => setOnlineOnly(!onlineOnly)}>
                {onlineOnly ? 'Online only' : 'All workers'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={autoRefresh}
                onClick={() => setAutoRefresh(!autoRefresh)}
                leadingIcon={
                  autoRefresh ? (
                    <span aria-hidden="true" className="size-2 rounded-full bg-success" />
                  ) : undefined
                }
              >
                {autoRefresh ? 'Live (30 s)' : 'Auto-refresh'}
              </Button>
            </>
          )}

          {view === 'timemachine' && (
            <>
              <input
                type="date"
                aria-label="From"
                value={tmStartDate}
                onChange={(e) => setTmStartDate(e.target.value)}
                className={`${CONTROL_CLASSES} ${borderClass(false)} !h-9 !w-auto`}
              />
              <span className="text-caption text-ink-subtle">to</span>
              <input
                type="date"
                aria-label="To"
                value={tmEndDate}
                onChange={(e) => setTmEndDate(e.target.value)}
                className={`${CONTROL_CLASSES} ${borderClass(false)} !h-9 !w-auto`}
              />
              <Button size="sm" onClick={fetchTimeMachine}>
                Load
              </Button>
            </>
          )}
        </div>

        <div className={`pointer-events-auto ml-auto flex items-center gap-2 p-2 ${GLASS_CARD}`}>
          {lastRefreshed && (
            <span className="hidden px-1 text-caption text-ink-subtle sm:block">
              Updated {lastRefreshed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
          {view !== 'timemachine' && (
            <Button
              size="sm"
              variant="secondary"
              isLoading={loading}
              leadingIcon={<RefreshCw size={15} strokeWidth={2} aria-hidden="true" />}
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          )}
        </div>
      </div>

      {/* Time machine playback, along the bottom */}
      {view === 'timemachine' && tmSnapshots.length > 1 && (
        <div className={`absolute bottom-4 left-1/2 z-10 flex w-[min(520px,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 px-4 py-3 lg:left-[calc(50%-190px)] ${GLASS_CARD}`}>
          <IconButton
            icon={tmPlaying ? Pause : Play}
            label={tmPlaying ? 'Pause' : 'Play'}
            tone="soft"
            onClick={() => setTmPlaying(!tmPlaying)}
          />
          <input
            type="range"
            aria-label="Day"
            min={0}
            max={tmSnapshots.length - 1}
            value={tmIndex}
            onChange={(e) => {
              setTmPlaying(false);
              setTmIndex(Number(e.target.value));
            }}
            className="min-w-0 flex-1 accent-[var(--color-primary)]"
          />
          <span className="tabular shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-caption text-primary">
            {tmSnapshots[tmIndex]?.date || '—'} · {tmSnapshots[tmIndex]?.active_count ?? 0} active
          </span>
        </div>
      )}

      {/* Legend, with the counts behind it */}
      {view !== 'timemachine' && (
        <div className={`absolute bottom-4 left-40 z-10 max-w-[calc(100%-11rem)] px-4 py-3 lg:max-w-[calc(100%-35rem)] ${GLASS_CARD}`}>
          {view === 'issues' ? (
            <div className="flex max-w-xl flex-wrap items-center gap-x-4 gap-y-1.5 text-caption">
              {sosCount > 0 && (
                <span className="flex items-center gap-1.5 text-danger">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-danger" />
                  SOS <span className="tabular">{sosCount}</span>
                </span>
              )}
              {typeCounts.map(([type, count]) => (
                <span key={type} className="flex items-center gap-1.5 text-ink-muted">
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: issueTypeColor(type) }} />
                  {getIssueTypeLabel(type)} <span className="tabular text-ink">{count}</span>
                </span>
              ))}
              <span className="flex items-center gap-1.5 border-l border-divider pl-4 font-normal text-ink-subtle">
                Size shows severity
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-4 text-caption">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-success" />
                Online <span className="tabular text-ink">{onlineCount}</span>
              </span>
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-neutral" />
                Offline <span className="tabular text-ink">{workerPoints.length - onlineCount}</span>
              </span>
            </div>
          )}
        </div>
      )}

      <IconButton
        icon={LocateFixed}
        label="Go to my location"
        size="lg"
        onClick={() => setLocateTrigger((n) => n + 1)}
        className="!absolute bottom-24 right-4 z-10 !rounded-full border border-border !bg-surface shadow-elevation-2 lg:right-[396px]"
      />

      {/* Side panel: what the points on the map add up to */}
      <aside
        aria-label={view === 'workers' ? 'Workers on the map' : 'Issues on the map'}
        className={`absolute bottom-4 right-4 top-4 z-10 hidden w-[360px] flex-col overflow-hidden lg:flex ${GLASS_CARD} !rounded-sheet`}
      >
        {view === 'workers' ? (
          <>
            <div className="border-b border-divider p-4">
              <h2 className="text-heading font-bold text-ink">Workers</h2>
              <p className="text-caption font-normal text-ink-subtle">
                {workerPoints.length.toLocaleString()} with a known location
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <PanelStat label="Online" value={onlineCount} tone="success" />
                <PanelStat label="Offline" value={workerPoints.length - onlineCount} tone="primary" />
              </div>
            </div>
            <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3">
              {workersByPresence.map((worker, index) => (
                <li key={worker.id ?? `worker-${index}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWorker(worker);
                      setFocusTarget({ lat: worker.latitude, lng: worker.longitude });
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-control border p-2.5 text-left transition-colors ${
                      selectedWorker?.id === worker.id
                        ? 'border-primary bg-primary-soft'
                        : 'border-divider bg-surface hover:border-border-strong/40'
                    }`}
                  >
                    <Avatar
                      name={worker.name}
                      size="sm"
                      tone={worker.is_online ? 'brand' : 'muted'}
                      status={worker.is_online ? 'online' : 'offline'}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">{worker.name}</span>
                      <span className="block truncate text-caption font-normal text-ink-subtle">
                        {worker.ward || 'No ward'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : view === 'timemachine' ? (
          <div className="p-4">
            <h2 className="text-heading font-bold text-ink">Time machine</h2>
            <p className="mt-1 text-sm text-ink-subtle">
              Pick a date range and press Load, then play it back to watch issues open and close day by day.
            </p>
            {tmSnapshots.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <PanelStat label="Days loaded" value={tmSnapshots.length} tone="primary" />
                <PanelStat label="Active that day" value={tmSnapshots[tmIndex]?.active_count ?? 0} tone="warning" />
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="border-b border-divider p-4">
              <h2 className="text-heading font-bold text-ink">Active issues</h2>
              <p className="text-caption font-normal text-ink-subtle">
                {issuePoints.length.toLocaleString()} on the map
                {busiestWards.length > 0 &&
                  ` · busiest: ${busiestWards.map(([ward, count]) => `${ward} (${count})`).join(', ')}`}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <PanelStat label="SOS" value={sosCount} tone="danger" />
                <PanelStat label="High severity" value={highCount} tone="warning" />
                <PanelStat label="On map" value={issuePoints.length} tone="primary" />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <h3 className="px-1 pb-2 text-[12px] font-bold uppercase tracking-wide text-ink-subtle">
                Needs attention
              </h3>
              {needsAttention.length === 0 ? (
                <p className="px-1 text-sm text-ink-subtle">No SOS or high-severity issues right now.</p>
              ) : (
                <ul className="space-y-1.5">
                  {needsAttention.map((point) => (
                    <li key={point.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIssue(point);
                          setFocusTarget({ lat: point.lat, lng: point.lng });
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-control border p-2.5 text-left transition-colors ${
                          selectedIssue?.id === point.id
                            ? 'border-primary bg-primary-soft'
                            : 'border-divider bg-surface hover:border-border-strong/40'
                        }`}
                      >
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-control ${
                            point.is_sos ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning'
                          }`}
                        >
                          {point.is_sos ? (
                            <Siren size={16} strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <MapPin size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink">
                            {getIssueTypeLabel(point.issue_type)}
                          </span>
                          <span className={`block truncate text-caption ${point.is_sos ? 'text-danger' : 'text-warning'}`}>
                            {point.is_sos ? 'SOS' : 'High severity'}
                            {point.ward_name ? ` · ${point.ward_name}` : ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </aside>

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface/30">
          <div className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold text-ink-muted ${GLASS_CARD}`}>
            <Spinner size="sm" label={null} className="text-primary" />
            Loading map data…
          </div>
        </div>
      )}

      {/* No data notice */}
      {!loading && positions.length === 0 && (
        <div className="absolute left-1/2 top-24 z-20 -translate-x-1/2 lg:left-[calc(50%-190px)]">
          <div className={`px-4 py-2.5 text-sm font-semibold text-ink-subtle ${GLASS_CARD}`}>
            No {view === 'issues' ? 'active issues' : view === 'workers' ? 'workers' : 'data for this date range'} to show
          </div>
        </div>
      )}
    </div>
  );
}

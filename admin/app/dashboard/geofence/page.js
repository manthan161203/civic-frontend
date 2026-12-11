'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Hexagon, MapPin, Pencil, Plus, Radius, Users } from 'lucide-react';
import { formatDateTime } from '@civic/domain';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import {
  findPageAfterDelete,
  parseZoneForm,
  removeZoneFromPage,
} from '@/features/adminComms/geofences.utils';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@/lib/apiError';
import { elapsed } from '@/lib/relativeTime';
import { useUiStore } from '@/store/uiStore';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { CivicMap, MapCircle, MapMarker } from '@/components/map/CivicMap';
import PanToPosition from '@/components/map/PanToPosition';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Skeleton, { SkeletonText } from '@/components/ui/Skeleton';
import Tabs from '@/components/ui/Tabs';
import Field, { CONTROL_CLASSES, FormError, borderClass } from '@/components/ui/Field';

const GUJARAT_CENTER = { lat: 22.2587, lng: 71.1924 };
const EMPTY_FORM = { name: '', latitude: '', longitude: '', radius_km: '0.5' };
const PAGE_SIZE = 6;
const ALERTS_PAGE_SIZE = 10;
const TITLE_MAX_LENGTH = 60;
const BODY_MAX_LENGTH = 200;

/**
 * Click the map to set the zone's centre; the pin can be dragged. Typed coordinates move the
 * map, and the circle shows how far the zone reaches.
 */
function ZoneCentrePicker({ latitude, longitude, radiusKm, onPick }) {
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const hasCentre = !Number.isNaN(lat) && !Number.isNaN(lng);
  const pick = useCallback((position) => onPick(position), [onPick]);
  return (
    <div className="h-52 w-full overflow-hidden rounded-control border border-border">
      <CivicMap defaultCenter={hasCentre ? { lat, lng } : GUJARAT_CENTER} defaultZoom={hasCentre ? 13 : 7} onClick={pick}>
        {hasCentre && (
          <>
            <PanToPosition lat={lat} lng={lng} />
            <MapCircle center={{ lat, lng }} radiusKm={parseFloat(radiusKm)} />
            <MapMarker position={{ lat, lng }} draggable onDragEnd={pick} />
          </>
        )}
      </CivicMap>
    </div>
  );
}

/** A labelled number input on the shared control chrome. */
function NumberInput({ id, label, value, onChange, step, placeholder, hint }) {
  return (
    <Field label={label} htmlFor={id} hint={hint} required>
      {({ describedBy, invalid }) => (
        <input
          id={id}
          type="number"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className={`${CONTROL_CLASSES} tabular ${borderClass(invalid)}`}
        />
      )}
    </Field>
  );
}

/** Create a zone, or edit `zone` (PATCH) when one is given. */
function ZoneFormModal({ zone, onClose, onSaved }) {
  const { addToast } = useUiStore();
  const isEdit = Boolean(zone);
  const nameInputRef = useRef(null);
  const [formData, setFormData] = useState(
    zone
      ? {
          name: zone.name,
          latitude: String(zone.latitude),
          longitude: String(zone.longitude),
          radius_km: String(zone.radius_km),
        }
      : EMPTY_FORM,
  );
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: (request) =>
      isEdit ? adminCommsApi.updateGeofence(zone.id, request) : adminCommsApi.createGeofence(request),
    onSuccess: (saved) => {
      addToast(isEdit ? `${saved.name} updated` : `${saved.name} created`, 'success');
      onSaved(isEdit);
      onClose();
    },
    onError: (err) => setError(getErrorMessage(err, isEdit ? 'Could not save the zone.' : 'Could not create the zone.')),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const parsed = parseZoneForm(formData);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    setError('');
    save.mutate(parsed.zone);
  };

  const pickCentre = useCallback(
    (position) =>
      setFormData((current) => ({
        ...current,
        latitude: position.lat.toFixed(6),
        longitude: position.lng.toFixed(6),
      })),
    [],
  );

  return (
    <Modal
      open
      onClose={onClose}
      icon="geofences"
      title={isEdit ? `Edit ${zone.name}` : 'New geofence'}
      description="Pick the centre on the map or type it, then set how far the zone reaches."
      dismissible={!save.isPending}
      initialFocus={nameInputRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="geofence-form"
            isLoading={save.isPending}
            loadingText={isEdit ? 'Saving…' : 'Creating…'}
          >
            {isEdit ? 'Save changes' : 'Create zone'}
          </Button>
        </>
      }
    >
      <form id="geofence-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Zone name" htmlFor="geofence-name" required>
          {({ describedBy, invalid }) => (
            <input
              id="geofence-name"
              ref={nameInputRef}
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Market area"
              required
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
            />
          )}
        </Field>

        <ZoneCentrePicker
          latitude={formData.latitude}
          longitude={formData.longitude}
          radiusKm={formData.radius_km}
          onPick={pickCentre}
        />

        <div className="grid grid-cols-2 gap-4">
          <NumberInput
            id="geofence-latitude"
            label="Latitude"
            step="0.0001"
            value={formData.latitude}
            onChange={(latitude) => setFormData({ ...formData, latitude })}
            placeholder={String(GUJARAT_CENTER.lat)}
            hint="Gujarat lies between about 20 and 24.7."
          />
          <NumberInput
            id="geofence-longitude"
            label="Longitude"
            step="0.0001"
            value={formData.longitude}
            onChange={(longitude) => setFormData({ ...formData, longitude })}
            placeholder={String(GUJARAT_CENTER.lng)}
            hint="Gujarat lies between about 68 and 74.5."
          />
        </div>

        <NumberInput
          id="geofence-radius"
          label="Radius (km)"
          step="0.1"
          value={formData.radius_km}
          onChange={(radius_km) => setFormData({ ...formData, radius_km })}
          placeholder="0.5"
          hint="How far from the centre the zone reaches."
        />

        <FormError message={error} />
      </form>
    </Modal>
  );
}

/** Write an alert for everyone inside `zone`; sending asks first, naming the zone. */
function SendAlertModal({ zone, onClose }) {
  const { addToast } = useUiStore();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const send = useMutation({
    mutationFn: () => adminCommsApi.sendGeofenceAlert({ geofence_id: zone.id, title: title.trim(), body: body.trim() }),
    onSuccess: (alert) => {
      addToast(`Alert queued for ${alert.recipients_notified} people in ${zone.name}`, 'success');
      queryClient.invalidateQueries({ queryKey: qk.geofences.all });
      onClose();
    },
    onError: (err) => setError(getErrorMessage(err, 'Could not send the alert.')),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError('Write a title and a message.');
      return;
    }
    setError('');
    const isConfirmed = await confirm({
      title: `Send to everyone inside ${zone.name}?`,
      description: `A push goes to every citizen within ${zone.radius_km} km of the zone's centre, in your area. It cannot be recalled.`,
      confirmLabel: 'Send alert',
    });
    if (isConfirmed) send.mutate();
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon="broadcast"
      title={`Alert ${zone.name}`}
      description={`Everyone inside this ${zone.radius_km} km zone gets a push.`}
      dismissible={!send.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={send.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="geofence-alert-form" isLoading={send.isPending} loadingText="Sending…">
            Send alert
          </Button>
        </>
      }
    >
      <form id="geofence-alert-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Title" htmlFor="geofence-alert-title" hint={`${title.length}/${TITLE_MAX_LENGTH}`} required>
          {({ describedBy }) => (
            <input
              id="geofence-alert-title"
              value={title}
              maxLength={TITLE_MAX_LENGTH}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water cut this evening"
              aria-describedby={describedBy}
              className={`${CONTROL_CLASSES} ${borderClass(false)}`}
            />
          )}
        </Field>
        <Field label="Message" htmlFor="geofence-alert-body" hint={`${body.length}/${BODY_MAX_LENGTH}`} required>
          {({ describedBy }) => (
            <textarea
              id="geofence-alert-body"
              rows={4}
              value={body}
              maxLength={BODY_MAX_LENGTH}
              onChange={(e) => setBody(e.target.value)}
              aria-describedby={describedBy}
              className={`${CONTROL_CLASSES} ${borderClass(false)} h-auto resize-y py-2.5 leading-relaxed`}
            />
          )}
        </Field>
        <FormError message={error} />
      </form>
    </Modal>
  );
}

const DETAIL_TABS = [
  { id: 'alerts', label: 'Alerts sent' },
  { id: 'workers', label: 'Workers inside' },
];

/** What has been sent to a zone, and which workers are in it now. */
function ZoneDetailsModal({ zone, onClose }) {
  const [tab, setTab] = useState('alerts');
  const [alertsPage, setAlertsPage] = useState(1);

  const alertsQuery = useQuery({
    queryKey: qk.geofences.alerts(zone.id, { page: alertsPage, size: ALERTS_PAGE_SIZE }),
    queryFn: ({ signal }) => adminCommsApi.listGeofenceAlerts(zone.id, alertsPage, ALERTS_PAGE_SIZE, { signal }),
    enabled: tab === 'alerts',
  });
  const workersQuery = useQuery({
    queryKey: qk.geofences.workers(zone.id),
    queryFn: ({ signal }) => adminCommsApi.listGeofenceWorkers(zone.id, { signal }),
    enabled: tab === 'workers',
  });

  const alerts = alertsQuery.data?.items ?? [];
  const workersInZone = workersQuery.data;

  return (
    <Modal open onClose={onClose} icon="geofences" title={zone.name} size="lg"
      description={`${zone.radius_km} km around ${zone.latitude.toFixed(4)}, ${zone.longitude.toFixed(4)}`}
    >
      <div className="space-y-4">
        <Tabs tabs={DETAIL_TABS} value={tab} onChange={setTab} label="Zone details" />

        {tab === 'alerts' ? (
          <AsyncBoundary
            loading={alertsQuery.isPending}
            error={alertsQuery.error}
            onRetry={alertsQuery.refetch}
            isEmpty={alerts.length === 0}
            skeleton={<SkeletonText lines={4} />}
            empty={<EmptyState size="sm" icon={BellRing} title="No alerts sent to this zone yet" />}
          >
            <ul className="divide-y divide-divider rounded-card border border-border">
              {alerts.map((alert) => (
                <li key={alert.id} className="px-4 py-3">
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{alert.title}</span>
                    <span className="tabular text-caption text-ink-subtle">{formatDateTime(alert.created_at)}</span>
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-ink-muted">{alert.body}</p>
                  <p className="mt-1 text-caption text-ink-subtle">
                    {alert.recipients_notified} reached
                    {alert.recipients_failed > 0 ? `, ${alert.recipients_failed} failed` : ''}
                    {alert.sent_by_name ? ` · by ${alert.sent_by_name}` : ''}
                  </p>
                </li>
              ))}
            </ul>
            {(alertsQuery.data?.total ?? 0) > ALERTS_PAGE_SIZE && (
              <Pagination
                page={alertsPage}
                pageSize={ALERTS_PAGE_SIZE}
                total={alertsQuery.data.total}
                onPageChange={setAlertsPage}
                compact
              />
            )}
          </AsyncBoundary>
        ) : (
          <AsyncBoundary
            loading={workersQuery.isPending}
            error={workersQuery.error}
            onRetry={workersQuery.refetch}
            isEmpty={(workersInZone?.workers.length ?? 0) === 0}
            skeleton={<SkeletonText lines={4} />}
            empty={
              <EmptyState
                size="sm"
                icon={Users}
                title="No workers inside this zone"
                description="A worker shows here when their last shared location is inside the circle."
              />
            }
          >
            {workersInZone && (
              <>
                <p className="text-sm text-ink-muted">
                  {workersInZone.total} inside, {workersInZone.fresh} with a location from the last{' '}
                  {workersInZone.stale_after_minutes} minutes.
                </p>
                <ul className="divide-y divide-divider rounded-card border border-border">
                  {workersInZone.workers.map((worker) => (
                    <li key={worker.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{worker.name || 'Unnamed worker'}</span>
                        <Badge tone={worker.is_online ? 'success' : 'neutral'} dot>
                          {worker.is_online ? 'Online' : 'Offline'}
                        </Badge>
                        {worker.is_stale && <Badge tone="warning">Old location</Badge>}
                      </span>
                      <span className="tabular text-caption text-ink-subtle">
                        {worker.distance_km.toFixed(2)} km from the centre
                        {worker.location_updated_at ? ` · seen ${elapsed(worker.location_updated_at)} ago` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </AsyncBoundary>
        )}
      </div>
    </Modal>
  );
}

export default function GeofenceAdminPage() {
  const confirm = useConfirm();
  const { addToast } = useUiStore();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  // Which dialog is open: { kind: 'form' | 'alert' | 'details', zone }.
  const [dialog, setDialog] = useState(null);

  const listParams = useMemo(() => ({ page, size: PAGE_SIZE }), [page]);
  const zonesQuery = useQuery({
    queryKey: qk.geofences.list(listParams),
    queryFn: ({ signal }) => adminCommsApi.listGeofences(page, PAGE_SIZE, { signal }),
  });
  const zones = zonesQuery.data?.items ?? [];
  const total = zonesQuery.data?.total ?? 0;

  const remove = useMutation({
    mutationFn: (zone) => adminCommsApi.deleteGeofence(zone.id),
    onSuccess: (_result, zone) => {
      // The header count read the page's `total`, which nothing lowered after a delete, so it
      // stayed at 1 with no zones left. The cached page is updated at once, then refetched.
      const updated = removeZoneFromPage(queryClient.getQueryData(qk.geofences.list(listParams)), zone.id);
      queryClient.setQueryData(qk.geofences.list(listParams), updated);
      setPage(findPageAfterDelete(page, updated?.items.length ?? 0));
      queryClient.invalidateQueries({ queryKey: qk.geofences.all });
      addToast(`${zone.name} deleted`, 'success');
    },
    onError: (err) => addToast(getErrorMessage(err, 'Could not delete the zone.'), 'error'),
  });

  const handleDelete = async (zone) => {
    const isConfirmed = await confirm({
      title: `Delete ${zone.name}?`,
      description: 'Its alert history stays, but the zone itself cannot be recovered.',
      tone: 'danger',
      confirmLabel: 'Delete zone',
    });
    if (isConfirmed) remove.mutate(zone);
  };

  const handleSaved = (isEdit) => {
    // A new zone is listed first, so the list goes back to page 1 to show it.
    if (!isEdit) setPage(1);
    queryClient.invalidateQueries({ queryKey: qk.geofences.all });
  };

  const addButton = (
    <Button
      leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />}
      onClick={() => setDialog({ kind: 'form', zone: null })}
    >
      Add zone
    </Button>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Geofences"
        count={zonesQuery.isPending ? undefined : total}
        subtitle="Circular zones on the map. Alerts sent to a zone reach the people inside it."
        actions={addButton}
      />

      {dialog?.kind === 'form' && (
        <ZoneFormModal zone={dialog.zone} onClose={() => setDialog(null)} onSaved={handleSaved} />
      )}
      {dialog?.kind === 'alert' && <SendAlertModal zone={dialog.zone} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'details' && <ZoneDetailsModal zone={dialog.zone} onClose={() => setDialog(null)} />}

      <AsyncBoundary
        loading={zonesQuery.isPending}
        error={zonesQuery.error}
        onRetry={zonesQuery.refetch}
        isEmpty={zones.length === 0}
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
                <Skeleton width="50%" height={16} />
                <Skeleton width="80%" height={12} className="mt-3" />
                <Skeleton width="35%" height={12} className="mt-2" />
              </div>
            ))}
          </div>
        }
        empty={
          <EmptyState
            bordered
            icon={Hexagon}
            title="No geofences yet"
            description="Add a zone to send alerts to everyone inside a circle on the map."
            action={addButton}
          />
        }
      >
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {zones.map((zone) => (
            <li key={zone.id} className="flex flex-col rounded-card border border-border bg-surface p-5 shadow-elevation-1">
              <div className="flex items-start gap-3">
                {/* A small radius mark: centre dot inside its ring, in the theme colours. */}
                <span aria-hidden="true" className="relative flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-primary/50 bg-primary-soft">
                  <span className="size-2.5 rounded-full bg-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold text-ink">{zone.name}</h3>
                  {zone.created_by_name && (
                    <p className="truncate text-caption text-ink-subtle">by {zone.created_by_name}</p>
                  )}
                </div>
                <IconButton
                  icon={Pencil}
                  size="sm"
                  label={`Edit ${zone.name}`}
                  onClick={() => setDialog({ kind: 'form', zone })}
                />
                <IconButton
                  icon="trash"
                  tone="danger"
                  size="sm"
                  label={`Delete ${zone.name}`}
                  onClick={() => handleDelete(zone)}
                  disabled={remove.isPending && remove.variables?.id === zone.id}
                />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-control bg-surface-alt px-3 py-2">
                  <dt className="flex items-center gap-1 text-caption text-ink-subtle">
                    <MapPin size={12} strokeWidth={2} aria-hidden="true" /> Centre
                  </dt>
                  <dd className="tabular mt-0.5 font-semibold text-ink">
                    {zone.latitude.toFixed(4)}, {zone.longitude.toFixed(4)}
                  </dd>
                </div>
                <div className="rounded-control bg-surface-alt px-3 py-2">
                  <dt className="flex items-center gap-1 text-caption text-ink-subtle">
                    <Radius size={12} strokeWidth={2} aria-hidden="true" /> Radius
                  </dt>
                  <dd className="tabular mt-0.5 font-semibold text-ink">{zone.radius_km} km</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-divider pt-4">
                <Button
                  size="sm"
                  onClick={() => setDialog({ kind: 'alert', zone })}
                  leadingIcon={<BellRing size={14} strokeWidth={2} aria-hidden="true" />}
                >
                  Send alert to this zone
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'details', zone })}>
                  Alerts and workers
                </Button>
              </div>
            </li>
          ))}
        </ul>

        {total > PAGE_SIZE && (
          <Card flush>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </Card>
        )}
      </AsyncBoundary>
    </div>
  );
}

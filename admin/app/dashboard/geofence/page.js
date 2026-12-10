'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Hexagon, MapPin, Plus, Radius } from 'lucide-react';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import { getErrorMessage } from '@/lib/apiError';
import { useUiStore } from '@/store/uiStore';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Skeleton from '@/components/ui/Skeleton';
import Field, { CONTROL_CLASSES, FormError, borderClass } from '@/components/ui/Field';

const GUJARAT_CENTER = { lat: 22.2587, lng: 71.1924 };
const EMPTY_FORM = { name: '', latitude: '', longitude: '', radius_km: '0.5' };

/** Click the map to set the zone's centre; the pin can be dragged. The fields stay editable too. */
function ZoneCentrePicker({ latitude, longitude, onPick }) {
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const hasCentre = !Number.isNaN(lat) && !Number.isNaN(lng);
  const pick = useCallback((position) => onPick(position), [onPick]);
  return (
    <div className="h-52 w-full overflow-hidden rounded-control border border-border">
      <CivicMap defaultCenter={hasCentre ? { lat, lng } : GUJARAT_CENTER} defaultZoom={hasCentre ? 13 : 7} onClick={pick}>
        {hasCentre && <MapMarker position={{ lat, lng }} draggable onDragEnd={pick} />}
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

export default function GeofenceAdminPage() {
  const confirm = useConfirm();
  const { addToast } = useUiStore();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const PAGE_SIZE = 5;

  /*
   * `GET /admin/geofences` is already paginated, so this only fetches the
   * current page and trusts `total` for the page count.
   *
   * It previously fetched 5 rows and then sliced those same 5 rows again
   * client-side, gating the pager on `zones.length > 5` — never true. The
   * effect also had an empty dependency array, so changing the page did not
   * refetch. Between the two, the list was permanently stuck on page 1 with no
   * visible controls.
   */
  const loadZones = async () => {
    setLoading(true);
    setError('');
    try {
      const zonePage = await adminCommsApi.listGeofences(page, PAGE_SIZE);
      setZones(zonePage.items);
      setTotal(zonePage.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load geofences'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadZones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      // Validate inputs
      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);
      const radius = parseFloat(formData.radius_km);

      if (isNaN(lat) || lat < -90 || lat > 90) {
        throw new Error('Latitude must be between -90 and 90');
      }

      if (isNaN(lng) || lng < -180 || lng > 180) {
        throw new Error('Longitude must be between -180 and 180');
      }

      if (isNaN(radius) || radius <= 0) {
        throw new Error('Radius must be greater than 0 km');
      }

      if (!formData.name || !formData.name.trim()) {
        throw new Error('Zone name is required');
      }

      await adminCommsApi.createGeofence({
        name: formData.name.trim(),
        latitude: lat,
        longitude: lng,
        radius_km: radius,
      });

      // Go back to the first page and refetch, rather than splicing a
      // locally-built row into a server-paginated list.
      if (page === 1) {
        await loadZones();
      } else {
        setPage(1);
      }
      setFormData(EMPTY_FORM);
      setShowForm(false);
      addToast('Geofence created successfully!', 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to create geofence');
      setError(errorMsg);
      addToast(errorMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    // A zone deletion is irreversible and now also removes it from the
    // jurisdiction scoping added in the backend pass, so it says what it does.
    const ok = await confirm({
      title: 'Delete this geofence?',
      description: 'Any alert history stays, but the zone itself cannot be recovered.',
      tone: 'danger',
      confirmLabel: 'Delete zone',
    });
    if (!ok) return;
    try {
      await adminCommsApi.deleteGeofence(id);
      setZones(zones.filter((z) => z.id !== id));
      addToast('Geofence deleted successfully!', 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to delete geofence');
      setError(errorMsg);
      addToast(errorMsg, 'error');
    }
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
    <div className="space-y-5">
      <PageHeader
        title="Geofences"
        count={loading ? undefined : total}
        subtitle="Circular zones on the map. Alerts sent to a zone reach the people inside it."
        actions={
          <Button leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => setShowForm(true)}>
            Add zone
          </Button>
        }
      />

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        icon="geofences"
        title="New geofence"
        description="Pick the centre on the map or type it, then set how far the zone reaches."
        dismissible={!submitting}
        initialFocus={nameInputRef}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowForm(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="geofence-form" isLoading={submitting} loadingText="Creating…">
              Create zone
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
                placeholder="e.g. City centre"
                required
                aria-describedby={describedBy}
                aria-invalid={invalid}
                className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
              />
            )}
          </Field>

          <ZoneCentrePicker latitude={formData.latitude} longitude={formData.longitude} onPick={pickCentre} />

          <div className="grid grid-cols-2 gap-4">
            <NumberInput
              id="geofence-latitude"
              label="Latitude"
              step="0.0001"
              value={formData.latitude}
              onChange={(latitude) => setFormData({ ...formData, latitude })}
              placeholder="19.0176"
            />
            <NumberInput
              id="geofence-longitude"
              label="Longitude"
              step="0.0001"
              value={formData.longitude}
              onChange={(longitude) => setFormData({ ...formData, longitude })}
              placeholder="72.8479"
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

          <FormError message={showForm ? error : ''} />
        </form>
      </Modal>

      {/* Zones */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
              <Skeleton width="50%" height={16} />
              <Skeleton width="80%" height={12} className="mt-3" />
              <Skeleton width="35%" height={12} className="mt-2" />
            </div>
          ))}
        </div>
      ) : zones.length === 0 && !error ? (
        <EmptyState
          bordered
          icon={Hexagon}
          title="No geofences yet"
          description="Add a zone to send alerts to everyone inside a circle on the map."
          action={
            <Button leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => setShowForm(true)}>
              Add zone
            </Button>
          }
        />
      ) : (
        <>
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
                    {/* "N workers" / "N alerts today" used to render here from
                        hardcoded zeroes — there is no endpoint behind either
                        figure. Showing the creator is at least true. */}
                    {zone.created_by_name && (
                      <p className="truncate text-caption text-ink-subtle">by {zone.created_by_name}</p>
                    )}
                  </div>
                  {/* "View Workers" and "Alerts" were inert — no handler, no
                      endpoint. Removed rather than left as decoration. */}
                  <IconButton icon="trash" tone="danger" size="sm" label={`Delete ${zone.name}`} onClick={() => handleDelete(zone.id)} />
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
              </li>
            ))}
          </ul>

          {total > PAGE_SIZE && (
            <Card flush>
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
            </Card>
          )}
        </>
      )}

      {error && !showForm && <FormError message={error} />}
    </div>
  );
}

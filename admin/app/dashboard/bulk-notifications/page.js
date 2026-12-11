'use client';
/**
 * Bulk location notifications: pick a point on the map and a radius, write the message, and
 * send one push to every citizen inside the circle.
 */

import { useState } from 'react';
import { BellRing, CircleCheck, MapPin, Send } from 'lucide-react';
import { CivicMap, MapCircle, MapMarker } from '@/components/map/CivicMap';
import PanToPosition from '@/components/map/PanToPosition';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import { useUiStore } from '@/store/uiStore';
import { logger } from '@/lib/logger';
import { getErrorMessage } from '@civic/api-client';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

const COMPONENT_NAME = 'BulkNotificationsPage';
const TITLE_MAX_LENGTH = 60;
const BODY_MAX_LENGTH = 200;
const RADIUS_PRESETS_KM = [0.5, 1, 2, 5];
const INPUT_CLASSES = `${CONTROL_CLASSES} ${borderClass(false)}`;
// Gujarat's centre: where the map and the circle start.
const GUJARAT_CENTER = { lat: 22.2587, lng: 71.1924 };

// ── Confirmation Modal ─────────────────────────────────────────────────────────
function ConfirmModal({ formData, onConfirm, onCancel, loading }) {
  return (
    <Modal
      open
      onClose={onCancel}
      title="Send this notification?"
      description="It goes to every citizen with notifications on inside the circle, and cannot be recalled."
      icon="broadcast"
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={onConfirm} isLoading={loading} loadingText="Sending…">
            Send notification
          </Button>
        </>
      }
    >
      <dl className="space-y-3 rounded-2xl border border-border bg-surface-alt p-4">
        <div>
          <dt className="text-caption text-ink-subtle">Title</dt>
          <dd className="mt-0.5 text-sm font-semibold text-ink">{formData.title}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-subtle">Message</dt>
          <dd className="mt-0.5 whitespace-pre-wrap text-sm text-ink-muted">{formData.body}</dd>
        </div>
        <div className="border-t border-divider pt-3">
          <dt className="text-caption text-ink-subtle">Area</dt>
          <dd className="tabular mt-0.5 text-sm text-ink-muted">
            {formData.radius_km} km around {formData.latitude.toFixed(4)}°N, {formData.longitude.toFixed(4)}°E
          </dd>
        </div>
      </dl>
    </Modal>
  );
}

export default function BulkNotificationsPage() {
  const { addToast } = useUiStore();
  const [formData, setFormData] = useState({
    latitude: GUJARAT_CENTER.lat,
    longitude: GUJARAT_CENTER.lng,
    radius_km: 2,
    title: '',
    body: '',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleChange = (field, value) => {
    if (field === 'latitude' || field === 'longitude' || field === 'radius_km') {
      setFormData((prev) => ({ ...prev, [field]: parseFloat(value) || 0 }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleMapClick = ({ lat, lng }) => {
    setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    logger.debug(COMPONENT_NAME, `Location set: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
  };

  const handleSendNotification = async () => {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      if (!formData.title.trim() || !formData.body.trim()) {
        setError('Please enter title and message');
        setLoading(false);
        return;
      }

      if (formData.radius_km <= 0) {
        setError('Radius must be greater than 0');
        setLoading(false);
        return;
      }

      const alert = await adminCommsApi.sendGeofenceAlert({
        latitude: formData.latitude,
        longitude: formData.longitude,
        radius_km: formData.radius_km,
        title: formData.title,
        body: formData.body,
      });

      setResult(alert);
      addToast(`Notification queued for ${alert.recipients_notified} people`, 'success');
      logger.info(COMPONENT_NAME, `Notification queued for ${alert.recipients_notified} people`);

      setFormData((prev) => ({
        ...prev,
        title: '',
        body: '',
      }));
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to send notification');
      setError(errorMsg);
      addToast(errorMsg, 'error');
      logger.error(COMPONENT_NAME, errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    // The map follows the form's point, so resetting the point recentres it.
    setFormData({
      latitude: GUJARAT_CENTER.lat,
      longitude: GUJARAT_CENTER.lng,
      radius_km: 2,
      title: '',
      body: '',
    });
    setResult(null);
    setError(null);
  };

  const radiusMeters = Math.round(formData.radius_km * 1000);
  const isValid = formData.title.trim() && formData.body.trim() && formData.radius_km > 0;

  const handleConfirmSend = async () => {
    await handleSendNotification();
    setShowConfirm(false);
  };

  return (
    <div className="space-y-6">
      {showConfirm && (
        <ConfirmModal
          formData={formData}
          onConfirm={handleConfirmSend}
          onCancel={() => setShowConfirm(false)}
          loading={loading}
        />
      )}

      <PageHeader
        title="Bulk notifications"
        subtitle="Send one push notification to every citizen inside a circle on the map."
      />

      {result && (
        <Card>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-control bg-success-soft text-success">
              <CircleCheck size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-bold text-ink">Notification sent</h2>
              <p className="tabular text-caption text-ink-subtle">
                {formData.radius_km} km around {formData.latitude.toFixed(4)}°N, {formData.longitude.toFixed(4)}°E
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Citizens notified" value={result.recipients_notified} tone="success" icon="checkCircle" />
            <StatCard
              label="Failed"
              value={result.recipients_failed}
              tone={result.recipients_failed > 0 ? 'danger' : 'default'}
              icon="xCircle"
            />
          </div>
        </Card>
      )}

      <FormError message={error} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          flush
          title="Where"
          subtitle="Click the map to set the centre of the circle."
        >
          <div className="h-[400px] w-full">
            <CivicMap defaultCenter={GUJARAT_CENTER} defaultZoom={13} onClick={handleMapClick}>
              {/* Typed coordinates move the map, and the circle shows who the push reaches. */}
              <PanToPosition lat={formData.latitude} lng={formData.longitude} />
              <MapCircle center={{ lat: formData.latitude, lng: formData.longitude }} radiusKm={formData.radius_km} />
              <MapMarker position={{ lat: formData.latitude, lng: formData.longitude }}>
                <span className="relative flex size-6 items-center justify-center">
                  <span className="absolute inline-flex size-full rounded-full bg-danger opacity-60 motion-safe:animate-ping" />
                  <span className="relative size-6 rounded-full border-2 border-surface bg-danger shadow-elevation-2" />
                </span>
              </MapMarker>
            </CivicMap>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-divider bg-surface-alt px-5 py-4">
            <Field label="Latitude" htmlFor="bulk-latitude">
              {() => (
                <input
                  id="bulk-latitude"
                  type="number"
                  step="0.0001"
                  value={formData.latitude}
                  onChange={(e) => handleChange('latitude', e.target.value)}
                  className={`${INPUT_CLASSES} tabular font-mono`}
                />
              )}
            </Field>
            <Field label="Longitude" htmlFor="bulk-longitude">
              {() => (
                <input
                  id="bulk-longitude"
                  type="number"
                  step="0.0001"
                  value={formData.longitude}
                  onChange={(e) => handleChange('longitude', e.target.value)}
                  className={`${INPUT_CLASSES} tabular font-mono`}
                />
              )}
            </Field>
          </div>
        </Card>

        <Card title="How far" subtitle="Everyone inside this radius gets the push.">
          <div className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="tabular text-[2rem] font-extrabold leading-none tracking-tight text-primary">
                {formData.radius_km}
              </span>
              <span className="text-sm font-semibold text-ink-muted">km</span>
              <span className="tabular ml-auto text-caption text-ink-subtle">{radiusMeters.toLocaleString()} m</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="10"
              step="0.1"
              aria-label="Radius in kilometres"
              value={formData.radius_km}
              onChange={(e) => handleChange('radius_km', e.target.value)}
              className="w-full cursor-pointer accent-[var(--color-primary)]"
            />
            <div>
              <p className="mb-1.5 text-label text-ink">Quick radius</p>
              <div className="grid grid-cols-4 gap-1.5">
                {RADIUS_PRESETS_KM.map((r) => (
                  <Button
                    key={r}
                    size="sm"
                    variant={formData.radius_km === r ? 'primary' : 'secondary'}
                    aria-pressed={formData.radius_km === r}
                    onClick={() => handleChange('radius_km', r)}
                  >
                    {r} km
                  </Button>
                ))}
              </div>
            </div>
            <Field label="Exact radius (km)" htmlFor="bulk-radius">
              {() => (
                <input
                  id="bulk-radius"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="10"
                  value={formData.radius_km}
                  onChange={(e) => handleChange('radius_km', e.target.value)}
                  className={`${INPUT_CLASSES} tabular`}
                />
              )}
            </Field>
          </div>
        </Card>
      </div>

      <Card title="What" subtitle="Short and specific: it shows as a phone notification.">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <Field label="Title" htmlFor="bulk-title" hint={`${formData.title.length}/${TITLE_MAX_LENGTH}`} required>
              {({ describedBy }) => (
                <input
                  id="bulk-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="e.g. Water maintenance alert"
                  maxLength={TITLE_MAX_LENGTH}
                  aria-describedby={describedBy}
                  className={`${INPUT_CLASSES} font-semibold`}
                />
              )}
            </Field>
            <Field label="Message" htmlFor="bulk-body" hint={`${formData.body.length}/${BODY_MAX_LENGTH}`} required>
              {({ describedBy }) => (
                <textarea
                  id="bulk-body"
                  value={formData.body}
                  onChange={(e) => handleChange('body', e.target.value)}
                  placeholder="e.g. Water pipe repair tomorrow. Expect low pressure from 8 AM to 4 PM."
                  maxLength={BODY_MAX_LENGTH}
                  rows={5}
                  aria-describedby={describedBy}
                  className={`${INPUT_CLASSES} h-auto resize-y py-2.5 leading-relaxed`}
                />
              )}
            </Field>
          </div>

          <div className="flex flex-col items-center rounded-card border border-primary/15 bg-primary-soft p-5">
            <p className="mb-4 self-start text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
              Live preview · Phone notification
            </p>
            <div aria-hidden="true" className="w-full max-w-sm rounded-2xl bg-surface p-3.5 shadow-elevation-2">
              <div className="flex items-center gap-2 text-caption text-ink-subtle">
                <span className="flex size-5 items-center justify-center rounded-[6px] bg-gradient-brand text-on-brand">
                  <BellRing size={11} strokeWidth={2.25} />
                </span>
                Civic Seva · now
              </div>
              <p className="mt-2 break-words text-sm font-bold text-ink">{formData.title || 'Notification title'}</p>
              <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-ink-muted">
                {formData.body || 'Your message will appear here…'}
              </p>
            </div>
            <p className="mt-3 flex items-center gap-1.5 self-start text-caption text-ink-muted">
              <MapPin size={13} strokeWidth={2} aria-hidden="true" className="text-danger" />
              Sent to citizens within {formData.radius_km} km
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-divider pt-4">
          <Button variant="secondary" onClick={clearForm} disabled={loading}>
            Clear
          </Button>
          <Button
            onClick={() => setShowConfirm(true)}
            disabled={loading || !isValid}
            leadingIcon={<Send size={16} strokeWidth={2} aria-hidden="true" />}
          >
            Send notification
          </Button>
        </div>
      </Card>
    </div>
  );
}

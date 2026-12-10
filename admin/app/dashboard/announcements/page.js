'use client';
import { useState, useEffect, useId } from 'react';
import { Building2, Globe, Landmark, MapPin, Megaphone } from 'lucide-react';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import { useLocationCascade } from '@/features/locations/locations.queries';
import { logger } from '@/lib/logger';
import { getErrorMessage } from '@/lib/apiError';
import { formatDate } from '@civic/domain';
import { useUiStore } from '@/store/uiStore';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import Tooltip from '@/components/ui/Tooltip';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';
import { resolveTone } from '@/components/ui/statusTones';
import { useConfirm } from '@/components/ui/ConfirmDialog';

const SCOPES = ['state', 'district', 'taluka', 'ward'];

const SCOPE_ICONS = {
  state: Globe,
  district: Landmark,
  taluka: Building2,
  ward: MapPin,
};

const SCOPE_OPTIONS = SCOPES.map((scope) => {
  const ScopeIcon = SCOPE_ICONS[scope];
  return {
    value: scope,
    label: resolveTone('announcementScope', scope).label,
    icon: <ScopeIcon size={14} strokeWidth={2} aria-hidden="true" />,
  };
});

const FILTER_OPTIONS = [{ value: '', label: 'All' }, ...SCOPE_OPTIONS];

// Gujarat's centre: where the optional map pin starts.
const DEFAULT_PIN = { lat: 22.2587, lng: 71.1924 };

const EMPTY_DRAFT = { title: '', body: '', scope: 'state' };

/**
 * The fields shared by "new" and "edit": title, message, audience and the optional map pin.
 * State lives in the parent so the live preview can read it as it is typed.
 */
function useAnnouncementDraft(announcement) {
  const [form, setForm] = useState(
    announcement
      ? { title: announcement.title, body: announcement.body, scope: announcement.scope }
      : EMPTY_DRAFT,
  );
  const [selectedDistrict, setSelectedDistrict] = useState(announcement?.district_id || '');
  const [selectedTaluka, setSelectedTaluka] = useState(announcement?.taluka_id || '');
  const [selectedWard, setSelectedWard] = useState(announcement?.ward_id || '');
  const [attachLocation, setAttachLocation] = useState(announcement ? announcement.location_lat != null : false);
  const [pin, setPin] = useState({
    lat: announcement?.location_lat || DEFAULT_PIN.lat,
    lng: announcement?.location_lng || DEFAULT_PIN.lng,
  });

  // Every level comes from the one cached location tree.
  const cascade = useLocationCascade({ districtId: selectedDistrict, talukaId: selectedTaluka });

  const chooseScope = (scope) => {
    setForm((current) => ({ ...current, scope }));
    setSelectedDistrict('');
    setSelectedTaluka('');
    setSelectedWard('');
  };

  const reset = () => {
    setForm(EMPTY_DRAFT);
    setSelectedDistrict('');
    setSelectedTaluka('');
    setSelectedWard('');
    setAttachLocation(false);
    setPin(DEFAULT_PIN);
  };

  // The name the citizen app shows as the sender's area, for the preview.
  const placeName =
    form.scope === 'ward'
      ? cascade.wards.find((ward) => ward.id === selectedWard)?.name
      : form.scope === 'taluka'
        ? cascade.talukas.find((taluka) => taluka.id === selectedTaluka)?.name
        : form.scope === 'district'
          ? cascade.districts.find((district) => district.id === selectedDistrict)?.name
          : undefined;

  return {
    form,
    setForm,
    chooseScope,
    selectedDistrict,
    setSelectedDistrict,
    selectedTaluka,
    setSelectedTaluka,
    selectedWard,
    setSelectedWard,
    attachLocation,
    setAttachLocation,
    pin,
    setPin,
    cascade,
    placeName,
    reset,
  };
}

function SelectControl({ id, label, value, onChange, disabled, placeholder, options }) {
  return (
    <Field label={label} htmlFor={id}>
      {({ describedBy }) => (
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-describedby={describedBy}
          className={`${CONTROL_CLASSES} ${borderClass(false)}`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** Title, message and (for a new post) the audience and its place. */
function AnnouncementFields({ draft, isScopeEditable, scopeLabel }) {
  const idPrefix = useId();
  const { form, setForm, cascade } = draft;
  const areaError = cascade.error ? 'Could not load the area list. Reload to try again.' : '';

  return (
    <div className="space-y-4">
      <Field label="Title" htmlFor={`${idPrefix}-title`} required>
        {({ describedBy }) => (
          <input
            id={`${idPrefix}-title`}
            required
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            placeholder="e.g. Water supply disruption today"
            aria-describedby={describedBy}
            className={`${CONTROL_CLASSES} ${borderClass(false)} font-semibold`}
          />
        )}
      </Field>

      <Field label="Message" htmlFor={`${idPrefix}-body`} hint="Plain text." required>
        {({ describedBy }) => (
          <textarea
            id={`${idPrefix}-body`}
            required
            rows={4}
            value={form.body}
            onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))}
            placeholder="Write the announcement message here…"
            aria-describedby={describedBy}
            className={`${CONTROL_CLASSES} ${borderClass(false)} h-auto resize-y py-2.5 leading-relaxed`}
          />
        )}
      </Field>

      {isScopeEditable ? (
        <div>
          <p className="mb-1.5 text-label text-ink">Audience</p>
          <SegmentedControl
            label="Audience"
            options={SCOPE_OPTIONS}
            value={form.scope}
            onChange={draft.chooseScope}
            className="w-full sm:w-auto"
          />
        </div>
      ) : (
        <div className="rounded-control border border-border bg-surface-alt px-3.5 py-2.5">
          <p className="text-caption text-ink-subtle">Audience</p>
          <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-ink">
            <StatusBadge kind="announcementScope" value={form.scope} />
            {scopeLabel}
          </p>
          <p className="mt-1 text-caption text-ink-subtle">
            The audience cannot change after posting; post a new announcement for a different area.
          </p>
        </div>
      )}

      {isScopeEditable && form.scope !== 'state' && (
        <div className="space-y-3 rounded-2xl border border-border bg-surface-alt p-4">
          {/* Without this, a failed area fetch is an empty dropdown and no
              explanation — the admin cannot pick a scope and cannot tell
              whether that is a bug or an empty database. */}
          <FormError message={areaError} />
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectControl
              id={`${idPrefix}-district`}
              label="District"
              value={draft.selectedDistrict}
              onChange={(value) => {
                draft.setSelectedDistrict(value);
                draft.setSelectedTaluka('');
                draft.setSelectedWard('');
              }}
              placeholder="Select district"
              options={cascade.districts}
            />
            {(form.scope === 'taluka' || form.scope === 'ward') && (
              <SelectControl
                id={`${idPrefix}-taluka`}
                label="Taluka"
                value={draft.selectedTaluka}
                onChange={(value) => {
                  draft.setSelectedTaluka(value);
                  draft.setSelectedWard('');
                }}
                disabled={!draft.selectedDistrict}
                placeholder="Select taluka"
                options={cascade.talukas}
              />
            )}
            {form.scope === 'ward' && (
              <SelectControl
                id={`${idPrefix}-ward`}
                label="Ward"
                value={draft.selectedWard}
                onChange={draft.setSelectedWard}
                disabled={!draft.selectedTaluka}
                placeholder="Select ward"
                options={cascade.wards}
              />
            )}
          </div>
        </div>
      )}

      <LocationPin draft={draft} />
    </div>
  );
}

/** The optional "View on map" pin citizens can open from the notice. */
function LocationPin({ draft }) {
  const idPrefix = useId();
  const { attachLocation, setAttachLocation, pin, setPin } = draft;

  return (
    <div>
      <Button
        variant={attachLocation ? 'secondary' : 'outline'}
        aria-pressed={attachLocation}
        onClick={() => setAttachLocation((current) => !current)}
        leadingIcon={<MapPin size={16} strokeWidth={2} aria-hidden="true" />}
      >
        {attachLocation ? 'Location attached, click the map to move the pin' : 'Attach a location (optional)'}
      </Button>

      {attachLocation && (
        <div className="mt-3 space-y-3">
          <div className="h-56 overflow-hidden rounded-2xl border border-border">
            <CivicMap defaultCenter={pin} defaultZoom={12} onClick={setPin} showControls={false}>
              <MapMarker position={pin} />
            </CivicMap>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude" htmlFor={`${idPrefix}-lat`}>
              {() => (
                <input
                  id={`${idPrefix}-lat`}
                  type="number"
                  step="any"
                  value={pin.lat.toFixed(6)}
                  onChange={(event) => setPin((current) => ({ ...current, lat: parseFloat(event.target.value) || current.lat }))}
                  className={`${CONTROL_CLASSES} ${borderClass(false)} tabular`}
                />
              )}
            </Field>
            <Field label="Longitude" htmlFor={`${idPrefix}-lng`}>
              {() => (
                <input
                  id={`${idPrefix}-lng`}
                  type="number"
                  step="any"
                  value={pin.lng.toFixed(6)}
                  onChange={(event) => setPin((current) => ({ ...current, lng: parseFloat(event.target.value) || current.lng }))}
                  className={`${CONTROL_CLASSES} ${borderClass(false)} tabular`}
                />
              )}
            </Field>
          </div>
          <p className="text-caption text-ink-subtle">Citizens will see a &ldquo;View on map&rdquo; button in the notice.</p>
        </div>
      )}
    </div>
  );
}

/** How the notice reads in the citizen app, drawn as a phone, updated as the admin types. */
function PhonePreview({ draft }) {
  const { form, placeName, attachLocation } = draft;
  const sender =
    form.scope === 'state' ? 'Statewide notice' : `${placeName || resolveTone('announcementScope', form.scope).label} notice`;

  return (
    <div className="flex flex-col items-center rounded-card border border-primary/15 bg-primary-soft p-6">
      <p className="mb-4 self-start text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
        Live preview · Citizen app
      </p>
      <div aria-hidden="true" className="w-64 rounded-[30px] bg-ink p-2 shadow-elevation-3">
        <div className="min-h-56 rounded-[23px] bg-canvas px-3 py-4">
          <div className="mx-auto mb-4 h-1 w-14 rounded-full bg-border" />
          <div className="flex gap-2.5 rounded-2xl bg-surface p-3 shadow-elevation-1">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-saffron-soft text-saffron-strong">
              <Megaphone size={16} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-ink-subtle">{sender} · now</p>
              <p className="mt-0.5 break-words text-[13px] font-bold text-ink">
                {form.title || 'Your title appears here'}
              </p>
              <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-ink-muted">
                {form.body || 'The message citizens will read appears here as you type.'}
              </p>
              {attachLocation && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                  <MapPin size={11} strokeWidth={2} />
                  View on map
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        Preview: {form.title}. {form.body}
      </p>
    </div>
  );
}

// ── Composer (new announcement) ───────────────────────────────────────────────
function Composer({ onCreated }) {
  const draft = useAnnouncementDraft(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { form, selectedDistrict, selectedTaluka, selectedWard, attachLocation, pin } = draft;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const payload = { ...form };
    if (form.scope === 'district' && selectedDistrict) payload.district_id = selectedDistrict;
    if (form.scope === 'taluka' && selectedTaluka) payload.taluka_id = selectedTaluka;
    if (form.scope === 'ward' && selectedWard) payload.ward_id = selectedWard;
    if (attachLocation) {
      payload.location_lat = pin.lat;
      payload.location_lng = pin.lng;
    }

    setSaving(true);
    try {
      await adminCommsApi.createAnnouncement(payload);
      useUiStore.getState().addToast('Announcement published successfully!', 'success');
      onCreated();
      draft.reset();
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to create announcement.');
      setError(errorMsg);
      useUiStore.getState().addToast(errorMsg, 'error');
    }
    setSaving(false);
  };

  const publishLabel =
    form.scope === 'state' ? 'Publish statewide' : `Publish to ${draft.placeName || resolveTone('announcementScope', form.scope).label.toLowerCase()}`;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Card title="New announcement" subtitle="Citizens in the area you pick get a push and see it in the app.">
        <form onSubmit={handleSubmit} className="space-y-5">
          <AnnouncementFields draft={draft} isScopeEditable />
          <FormError message={error} />
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-divider pt-4">
            <Button variant="secondary" onClick={draft.reset} disabled={saving}>
              Clear
            </Button>
            <Button type="submit" isLoading={saving} loadingText="Publishing…">
              {publishLabel}
            </Button>
          </div>
        </form>
      </Card>
      <div className="lg:sticky lg:top-24">
        <PhonePreview draft={draft} />
      </div>
    </div>
  );
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
function EditModal({ announcement, onClose, onSaved }) {
  const draft = useAnnouncementDraft(announcement);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const formId = useId();
  const { form, attachLocation, pin } = draft;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    /*
     * `PATCH /admin/announcements/{id}` now exists.
     *
     * It did not for a long time: this handler used to set an error explaining
     * that editing was unsupported and telling the operator to delete and
     * republish — which minted a new id and re-pushed to every recipient.
     *
     * Two things the endpoint deliberately does not do, which the UI has to
     * reflect rather than hide:
     *
     *  - **Editing never re-notifies.** The server leaves `push_dispatched_at`
     *    alone, so anyone who already received the original will not see the
     *    correction. The toast says so when that applies.
     *  - **Scope is not editable.** The citizens who received a ward
     *    announcement are not the ones who would receive it as a district one,
     *    so re-scoping is a new post, not an edit. The modal shows the audience
     *    read-only, and `scope` and its target ids are not sent.
     */
    setSaving(true);
    try {
      const data = await adminCommsApi.updateAnnouncement(announcement.id, {
        title: form.title,
        body: form.body,
        ...(attachLocation
          ? { location_lat: pin.lat, location_lng: pin.lng }
          : // An explicit null clears the pin; omitting it would leave the old
            // one in place, which is not what unticking the box means.
            { location_lat: null, location_lng: null }),
      });
      useUiStore.getState().addToast(
        data.push_dispatched_at
          ? 'Announcement updated. It was already delivered, so recipients keep the original.'
          : 'Announcement updated.',
        'success',
      );
      onSaved();
      onClose();
    } catch (err) {
      const message = getErrorMessage(err, 'Could not update the announcement.');
      setError(message);
      logger.error('Announcements', 'Update failed', err, { id: announcement.id });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit announcement"
      description={
        announcement.push_dispatched_at
          ? 'Already delivered: people who got the push keep the original text.'
          : 'Changes show in the app; nobody is notified again.'
      }
      icon="announcements"
      size="lg"
      dismissible={!saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={saving} loadingText="Saving…">
            Save changes
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <AnnouncementFields
          draft={draft}
          isScopeEditable={false}
          scopeLabel={announcement.ward_name || announcement.taluka_name || announcement.district_name || ''}
        />
        <FormError message={error} />
      </form>
    </Modal>
  );
}

function AnnouncementSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading announcements">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
          <Skeleton height={18} width="12rem" />
          <Skeleton height={12} className="mt-3" />
          <Skeleton height={12} width="75%" className="mt-2" />
        </div>
      ))}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function AnnouncementsPage() {
  const confirm = useConfirm();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState(null);
  const [filterScope, setFilterScope] = useState('');

  const load = () => {
    setLoading(true);
    adminCommsApi.listAnnouncements({ size: 100 })
      .then((page) => setAnnouncements(page.items))
      .catch((err) => {
        logger.error('Announcements', 'Failed to load announcements', err);
        setAnnouncements([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: 'Delete this announcement?',
      description:
        'It disappears from every citizen’s list. Anyone who already received the push keeps it.',
      tone: 'danger',
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    try {
      await adminCommsApi.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      useUiStore.getState().addToast(
        getErrorMessage(err, 'Could not delete the announcement'),
        'error',
      );
      logger.error('Announcements', 'Delete failed', err, { id });
    }
  };

  const visible = filterScope ? announcements.filter((a) => a.scope === filterScope) : announcements;
  const filterLabel = filterScope ? resolveTone('announcementScope', filterScope).label.toLowerCase() : '';

  return (
    <div className="space-y-8">
      {editTarget && (
        <EditModal announcement={editTarget} onClose={() => setEditTarget(null)} onSaved={load} />
      )}

      <PageHeader
        title="Announcements"
        subtitle="Post a notice to a ward, taluka, district or the whole state."
      />

      <Composer onCreated={load} />

      <section aria-labelledby="announcements-published" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="announcements-published" className="text-heading font-bold text-ink">
            Published
            {!loading && (
              <span className="tabular ml-2 text-sm font-semibold text-ink-subtle">{visible.length}</span>
            )}
          </h2>
          <SegmentedControl label="Filter by audience" size="sm" options={FILTER_OPTIONS} value={filterScope} onChange={setFilterScope} />
        </div>

        {loading ? (
          <AnnouncementSkeleton />
        ) : visible.length === 0 ? (
          <EmptyState
            bordered
            icon={Megaphone}
            title={filterScope ? `No ${filterLabel} announcements` : 'No announcements yet'}
            description={
              filterScope
                ? 'Pick another audience above, or post one with the form.'
                : 'What you publish with the form above will appear here.'
            }
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((a) => (
              <li key={a.id} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-saffron-soft text-saffron-strong">
                      <Megaphone size={18} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-ink">{a.title}</h3>
                        <StatusBadge kind="announcementScope" value={a.scope} />
                        {(a.ward_name || a.taluka_name || a.district_name) && (
                          <span className="text-caption text-ink-subtle">
                            {a.ward_name || a.taluka_name || a.district_name}
                          </span>
                        )}
                        {a.location_lat != null && (
                          <Badge tone="success">
                            <MapPin size={11} strokeWidth={2} aria-hidden="true" />
                            Location
                          </Badge>
                        )}
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">{a.body}</p>
                      <p className="mt-2 text-caption text-ink-subtle">{formatDate(a.created_at, 'en-IN')}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Tooltip
                      label={
                        a.push_dispatched_at
                          ? 'Already delivered: edits will not re-notify recipients'
                          : 'Edit this announcement'
                      }
                    >
                      <Button size="sm" variant="secondary" onClick={() => setEditTarget(a)}>
                        Edit
                      </Button>
                    </Tooltip>
                    <Button size="sm" variant="ghost" tone="danger" onClick={() => handleDelete(a.id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

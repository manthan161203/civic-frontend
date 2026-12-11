'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { CivicMap, MapMarker, useCivicMap } from '@/components/map/CivicMap';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { locationsApi } from '@/features/locations/locations.api';
import { useLocationTree } from '@/features/locations/locations.queries';
import { Landmark, MapPin, MapPinned, Plus } from 'lucide-react';
import { getErrorMessage } from '@/lib/apiError';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { logger } from '@/lib/logger';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import Spinner from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Field, { CONTROL_CLASSES, borderClass } from '@/components/ui/Field';
import { SkeletonRegion, SkeletonText } from '@/components/ui/Skeleton';

// ── Ward Map Picker (MapLibre) ───────────────────────────────────────────────
// Defined outside LocationsPage so React never unmounts it during re-renders.

const GUJARAT_CENTER = { lat: 22.2587, lng: 71.1924 };
const PIN_ZOOM = 14;

function PanToCoords({ lat, lon }) {
  const map = useCivicMap();
  useEffect(() => {
    if (!map.isReady || lat == null || lon == null) return;
    map.panTo({ lat, lng: lon }, PIN_ZOOM);
  }, [map, lat, lon]);
  return null;
}

function WardMapPicker({ lat, lon, onSetLat, onSetLon, onManualSet, fallbackCenter }) {
  const hasCoords = lat != null && lon != null;
  const defaultCenter = hasCoords ? { lat, lng: lon } : (fallbackCenter || GUJARAT_CENTER);
  const defaultZoom = hasCoords ? PIN_ZOOM : fallbackCenter ? 11 : 8;
  const placePin = useCallback((position) => {
    onSetLat(position.lat);
    onSetLon(position.lng);
    onManualSet?.();
  }, [onSetLat, onSetLon, onManualSet]);

  return (
    <div className="h-56 w-full overflow-hidden rounded-control border border-border">
      <CivicMap defaultCenter={defaultCenter} defaultZoom={defaultZoom} onClick={placePin}>
        {hasCoords && <MapMarker position={{ lat, lng: lon }} draggable onDragEnd={placePin} />}
        <PanToCoords lat={lat} lon={lon} />
      </CivicMap>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function LocationsPage() {
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { tree, isPending: loading } = useLocationTree();
  const [expanded, setExpanded] = useState({});
  const [adding, setAdding] = useState(null); // { type, parentId, parentName, grandparentName }
  const [editing, setEditing] = useState(null); // { type, id, currentName, currentWardNumber, talukaName, districtName }
  const [newName, setNewName] = useState('');
  const [newWardNumber, setNewWardNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [wardLat, setWardLat] = useState(null);
  const [wardLon, setWardLon] = useState(null);
  const [geoStatus, setGeoStatus] = useState(null); // null | 'fetching' | 'success' | 'manual' | 'failed'
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const geocodingRef = useRef(false);
  const nameInputRef = useRef(null);

  // Refetches the one shared tree, so every other screen sees the change too.
  const reloadTree = async () => {
    try {
      await queryClient.invalidateQueries({ queryKey: qk.locations.all });
    } catch (err) {
      logger.error('Locations', 'Failed to reload location tree', err);
      addToast('Could not reload locations. Try refreshing the page.', 'error');
    }
  };

  const toggle = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const resetWardCoords = () => {
    geocodingRef.current = false;
    setWardLat(null);
    setWardLon(null);
    setGeoStatus(null);
  };

  const openAdd = (type, parentId, parentName, grandparentName = null, parentLat = null, parentLon = null) => {
    setAdding({ type, parentId, parentName, grandparentName, parentLat, parentLon });
    setNewName('');
    setNewWardNumber('');
    setSuggestions([]);
    setShowSuggestions(false);
    resetWardCoords();
  };

  const openEdit = (
    type, id, currentName,
    currentWardNumber = null,
    centroid_lat = null, centroid_lon = null,
    talukaName = null, districtName = null,
  ) => {
    setEditing({ type, id, currentName, currentWardNumber, talukaName, districtName });
    setNewName(currentName);
    setNewWardNumber(currentWardNumber || '');
    setSuggestions([]);
    setShowSuggestions(false);
    setWardLat(centroid_lat);
    setWardLon(centroid_lon);
    setGeoStatus(centroid_lat != null ? 'success' : null);
  };

  // Looks the name up through the backend's cached geocoder. Run on request ("Find on map"),
  // never as the admin types: Nominatim's policy forbids autocomplete.
  const geocodeLocation = async () => {
    if (geocodingRef.current) return;
    const type = adding?.type || editing?.type;
    const name = newName.trim();
    if (!name || !type) return;
    geocodingRef.current = true;
    setGeoStatus('fetching');
    try {
      const [match] = await locationsApi.geocode(`${name}, Gujarat, India`);
      if (match) {
        setWardLat(match.latitude);
        setWardLon(match.longitude);
        setGeoStatus('success');
      } else {
        setGeoStatus('failed');
      }
    } catch (e) {
      // The banner already tells the user; this is so a systematic geocoding
      // outage is visible to whoever runs the service rather than looking like
      // a run of unlucky addresses.
      logger.warn('Locations', 'Geocoding failed', e);
      setGeoStatus('failed');
    } finally {
      geocodingRef.current = false;
    }
  };

  // Debounced suggestions from the locations already in the database.
  useEffect(() => {
    const ctx = adding || editing;
    if (!ctx || newName.trim().length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    const type = ctx.type;
    const districtId = adding ? (type === 'taluka' ? adding.parentId : null) : null;
    const talukaId = adding ? (type === 'ward' ? adding.parentId : null) : null;
    let cancelled = false;
    const t = setTimeout(async () => {
      const matches = await locationsApi
        .suggest({ searchText: newName.trim(), level: type, districtId, talukaId })
        .catch(() => []);
      if (cancelled) return;
      setSuggestions(matches);
      setShowSuggestions(matches.length > 0);
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [newName, adding, editing]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (adding.type === 'ward' && !newWardNumber) return;
    setSaving(true);
    try {
      if (adding.type === 'district') {
        await locationsApi.createDistrict({ name: newName.trim(), centroid_lat: wardLat, centroid_lon: wardLon });
      } else if (adding.type === 'taluka') {
        await locationsApi.createTaluka(adding.parentId, { name: newName.trim(), centroid_lat: wardLat, centroid_lon: wardLon });
      } else if (adding.type === 'ward') {
        await locationsApi.createWard(adding.parentId, {
          name: newName.trim(),
          ward_number: parseInt(newWardNumber, 10),
          centroid_lat: wardLat,
          centroid_lon: wardLon,
        });
      }
      // Reload tree BEFORE closing modal to ensure state sync
      await reloadTree();
      setAdding(null);
      resetWardCoords();
      addToast(`${adding.type.charAt(0).toUpperCase() + adding.type.slice(1)} created successfully!`, 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to create');
      addToast(errorMsg, 'error');
      setSaving(false);
      return;
    }
    setSaving(false);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (editing.type === 'ward' && !newWardNumber) return;
    setSaving(true);
    try {
      if (editing.type === 'district') {
        await locationsApi.updateDistrict(editing.id, { name: newName.trim(), centroid_lat: wardLat, centroid_lon: wardLon });
      } else if (editing.type === 'taluka') {
        await locationsApi.updateTaluka(editing.id, { name: newName.trim(), centroid_lat: wardLat, centroid_lon: wardLon });
      } else if (editing.type === 'ward') {
        await locationsApi.updateWard(editing.id, {
          name: newName.trim(),
          ward_number: parseInt(newWardNumber, 10),
          centroid_lat: wardLat,
          centroid_lon: wardLon,
        });
      }
      // Reload tree BEFORE closing modal to ensure state sync
      await reloadTree();
      setEditing(null);
      resetWardCoords();
      addToast(`${editing.type.charAt(0).toUpperCase() + editing.type.slice(1)} updated successfully!`, 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to update');
      addToast(errorMsg, 'error');
      setSaving(false);
      return;
    }
    setSaving(false);
  };

  const handleDelete = async (type, id) => {
    // The most destructive action in the console: deleting a district takes
    // its talukas and wards with it, and every user scoped to them loses their
    // jurisdiction. Typing the name is the point.
    const ok = await confirm({
      title: `Delete this ${type}?`,
      description:
        'Every taluka, ward and record beneath it is deleted too. This cannot be undone.',
      tone: 'danger',
      confirmLabel: `Delete ${type}`,
      requireTyping: 'DELETE',
    });
    if (!ok) return;
    try {
      if (type === 'district') await locationsApi.deleteDistrict(id);
      else if (type === 'taluka') await locationsApi.deleteTaluka(id);
      else if (type === 'ward') await locationsApi.deleteWard(id);
      await reloadTree();
      addToast(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully!`, 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to delete');
      addToast(errorMsg, 'error');
    }
  };

  // ── Geocode status line (called as a function, not as a JSX component) ────
  const GeoStatusBanner = () => {
    const locType = adding?.type || editing?.type || 'location';
    if (geoStatus === 'fetching') return (
      <div className="flex items-center gap-1.5 text-caption text-primary">
        <Spinner size="sm" label={null} />
        Finding it on the map…
      </div>
    );
    // A pin the admin placed by hand was not "found"; the wording says what happened.
    if (geoStatus === 'success' || geoStatus === 'manual') return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption text-success">
          {geoStatus === 'manual'
            ? 'Pin placed. Drag it if it is not quite right.'
            : 'Found. Drag the pin if it is not quite right.'}
        </span>
        <Button size="sm" variant="ghost" onClick={() => { setWardLat(null); setWardLon(null); geocodeLocation(); }}>
          Find again
        </Button>
      </div>
    );
    if (geoStatus === 'failed') return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption text-warning">Not found. Click the map to place the pin.</span>
        <Button size="sm" variant="ghost" onClick={geocodeLocation}>
          Try again
        </Button>
      </div>
    );
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption text-ink-subtle">Type the {locType} name, then find it on the map.</span>
        <Button size="sm" variant="secondary" onClick={geocodeLocation} disabled={!newName.trim()}>
          Find on map
        </Button>
      </div>
    );
  };

  // ── The form both dialogs share ────────────────────────────────────────────
  const formContext = adding || editing;
  const formType = formContext?.type ?? 'location';
  const formTypeLabel = formType.charAt(0).toUpperCase() + formType.slice(1);
  const closeForm = () => {
    setAdding(null);
    setEditing(null);
    resetWardCoords();
  };
  const parentMapCenter = adding?.parentLat != null
    ? { lat: adding.parentLat, lng: adding.parentLon }
    : null;

  const canAddTaluka = user?.role === 'admin' || user?.role === 'district_admin';
  const canAddWard = canAddTaluka || user?.role === 'taluka_admin';
  const canEditTaluka = canAddTaluka;
  const isSuperAdmin = user?.role === 'admin';

  const visibleDistricts = tree.filter((district) =>
    user?.role === 'admin' ? true : district.id === user?.district_id
  );

  // Row actions show on hover and whenever a control in the row has keyboard focus.
  const rowActions = 'flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100';

  const locatedDot = (hasCoords) => (
    <span
      title={hasCoords ? 'On the map' : 'Not on the map yet'}
      className={`size-2 shrink-0 rounded-full ${hasCoords ? 'bg-success' : 'bg-border-strong'}`}
    >
      <span className="sr-only">{hasCoords ? 'On the map' : 'Not on the map yet'}</span>
    </span>
  );

  const coordinates = (lat, lon) =>
    lat != null ? (
      <span className="tabular hidden font-mono text-caption text-ink-subtle lg:inline">
        {lat.toFixed(4)}, {lon.toFixed(4)}
      </span>
    ) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Locations"
        subtitle="Districts, talukas and wards. Every issue, worker and admin belongs to one of these places."
        actions={
          isSuperAdmin && (
            <Button leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => openAdd('district', null, null)}>
              Add district
            </Button>
          )
        }
      />

      <Modal
        open={Boolean(formContext)}
        onClose={closeForm}
        icon="locations"
        title={`${adding ? 'Add' : 'Edit'} ${formType}`}
        description={adding?.parentName ? `Inside ${adding.parentName}` : undefined}
        dismissible={!saving}
        initialFocus={nameInputRef}
        footer={
          <>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="location-form" isLoading={saving} loadingText={adding ? 'Saving…' : 'Updating…'}>
              {adding ? `Add ${formType}` : 'Save changes'}
            </Button>
          </>
        }
      >
        {formContext && (
          <form id="location-form" onSubmit={adding ? handleAdd : handleEdit} className="space-y-4">
            {adding?.type === 'district' && (
              <Field label="State" htmlFor="location-state">
                {({ describedBy }) => (
                  <input
                    id="location-state"
                    disabled
                    value="Gujarat"
                    aria-describedby={describedBy}
                    className={`${CONTROL_CLASSES} ${borderClass(false)}`}
                  />
                )}
              </Field>
            )}
            <Field label={`${formTypeLabel} name`} htmlFor="location-name" required>
              {({ describedBy, invalid }) => (
                <div className="relative">
                  <input
                    id="location-name"
                    ref={nameInputRef}
                    required
                    autoComplete="off"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    placeholder={`${formTypeLabel} name`}
                    aria-describedby={describedBy}
                    aria-invalid={invalid}
                    className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <ul className="absolute left-0 right-0 top-full z-10 mt-1.5 max-h-44 overflow-y-auto rounded-control border border-border bg-surface-raised p-1 shadow-elevation-2">
                      {suggestions.map((s) => (
                        <li
                          key={s.id}
                          onMouseDown={() => {
                            setNewName(s.name);
                            if (s.centroid_lat != null) { setWardLat(s.centroid_lat); setWardLon(s.centroid_lon); setGeoStatus('success'); }
                            setShowSuggestions(false);
                          }}
                          className="cursor-pointer rounded-[10px] px-3 py-2 text-sm hover:bg-primary-soft"
                        >
                          <span className="font-semibold text-ink">{s.name}</span>
                          {s.path && <span className="ml-2 text-caption text-ink-subtle">{s.path}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Field>
            {formType === 'ward' && (
              <Field label="Ward number" htmlFor="location-ward-number" required>
                {({ describedBy, invalid }) => (
                  <input
                    id="location-ward-number"
                    type="number"
                    required
                    min="1"
                    value={newWardNumber}
                    onChange={(e) => setNewWardNumber(e.target.value)}
                    placeholder="Ward number"
                    aria-describedby={describedBy}
                    aria-invalid={invalid}
                    className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
                  />
                )}
              </Field>
            )}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-label text-ink">Location on the map</span>
                {wardLat != null && wardLon != null && (
                  <span className="tabular font-mono text-caption text-ink-subtle">
                    {wardLat.toFixed(5)}, {wardLon.toFixed(5)}
                  </span>
                )}
              </div>
              {GeoStatusBanner()}
              <WardMapPicker lat={wardLat} lon={wardLon} onSetLat={setWardLat} onSetLon={setWardLon} onManualSet={() => setGeoStatus('manual')} fallbackCenter={parentMapCenter} />
              <p className="text-caption text-ink-subtle">Click the map to place the pin; drag it to adjust.</p>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Tree ── */}
      {loading ? (
        <Card>
          <SkeletonRegion label="Loading locations">
            <SkeletonText lines={6} />
          </SkeletonRegion>
        </Card>
      ) : tree.length === 0 ? (
        <EmptyState
          bordered
          icon={MapPinned}
          title="No locations yet"
          description={isSuperAdmin ? 'Add a district to start; talukas and wards go inside it.' : 'A super admin has not added any districts yet.'}
          action={
            isSuperAdmin && (
              <Button leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => openAdd('district', null, null)}>
                Add district
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleDistricts.map((district) => {
            const isDistrictOpen = Boolean(expanded[`d-${district.id}`]);
            const talukas = (district.talukas ?? []).filter((taluka) => {
              if (user?.role === 'taluka_admin' || user?.role === 'ward_admin') return taluka.id === user?.taluka_id;
              return true;
            });
            return (
              <Card key={district.id} flush>
                {/* District */}
                <div className="group flex items-center gap-3 px-4 py-3.5">
                  <IconButton
                    icon="chevronRight"
                    label={isDistrictOpen ? `Hide talukas in ${district.name}` : `Show talukas in ${district.name}`}
                    aria-expanded={isDistrictOpen}
                    onClick={() => toggle(`d-${district.id}`)}
                    className={`transition-transform duration-[var(--duration-short-4)] ${isDistrictOpen ? 'rotate-90' : ''}`}
                  />
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <Landmark size={20} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-bold text-ink">
                      <span className="truncate">{district.name}</span>
                      {locatedDot(district.centroid_lat != null)}
                    </p>
                    <p className="text-caption text-ink-subtle">
                      District · {district.talukas?.length || 0} {district.talukas?.length === 1 ? 'taluka' : 'talukas'}
                    </p>
                  </div>
                  {coordinates(district.centroid_lat, district.centroid_lon)}
                  <div className={rowActions}>
                    {canAddTaluka && (
                      <Button
                        size="sm"
                        variant="ghost"
                        leadingIcon={<Plus size={14} strokeWidth={2} aria-hidden="true" />}
                        onClick={() => openAdd('taluka', district.id, district.name, null, district.centroid_lat, district.centroid_lon)}
                      >
                        Taluka
                      </Button>
                    )}
                    {isSuperAdmin && (
                      <>
                        <IconButton icon="edit" size="sm" label={`Edit ${district.name}`} onClick={() => openEdit('district', district.id, district.name, null, district.centroid_lat, district.centroid_lon)} />
                        <IconButton icon="trash" size="sm" tone="danger" label={`Delete ${district.name}`} onClick={() => handleDelete('district', district.id)} />
                      </>
                    )}
                  </div>
                </div>

                {/* Talukas */}
                {isDistrictOpen && (
                  <ul className="space-y-2 border-t border-divider bg-surface-alt/60 p-3 sm:pl-14">
                    {talukas.length === 0 && (
                      <li className="px-3 py-2 text-sm text-ink-subtle">No talukas in this district yet.</li>
                    )}
                    {talukas.map((taluka) => {
                      const isTalukaOpen = Boolean(expanded[`t-${taluka.id}`]);
                      return (
                        <li key={taluka.id} className="overflow-hidden rounded-control border border-border bg-surface">
                          <div className="group flex items-center gap-3 px-3 py-2.5">
                            <IconButton
                              icon="chevronRight"
                              size="sm"
                              label={isTalukaOpen ? `Hide wards in ${taluka.name}` : `Show wards in ${taluka.name}`}
                              aria-expanded={isTalukaOpen}
                              onClick={() => toggle(`t-${taluka.id}`)}
                              className={`transition-transform duration-[var(--duration-short-4)] ${isTalukaOpen ? 'rotate-90' : ''}`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-2 font-semibold text-ink">
                                <span className="truncate">{taluka.name}</span>
                                {locatedDot(taluka.centroid_lat != null)}
                              </p>
                              <p className="text-caption text-ink-subtle">
                                Taluka · {taluka.wards?.length || 0} {taluka.wards?.length === 1 ? 'ward' : 'wards'}
                              </p>
                            </div>
                            {coordinates(taluka.centroid_lat, taluka.centroid_lon)}
                            <div className={rowActions}>
                              {canAddWard && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  leadingIcon={<Plus size={14} strokeWidth={2} aria-hidden="true" />}
                                  onClick={() => openAdd('ward', taluka.id, taluka.name, district.name, taluka.centroid_lat, taluka.centroid_lon)}
                                >
                                  Ward
                                </Button>
                              )}
                              {canEditTaluka && (
                                <>
                                  <IconButton icon="edit" size="sm" label={`Edit ${taluka.name}`} onClick={() => openEdit('taluka', taluka.id, taluka.name, null, taluka.centroid_lat, taluka.centroid_lon, null, district.name)} />
                                  <IconButton icon="trash" size="sm" tone="danger" label={`Delete ${taluka.name}`} onClick={() => handleDelete('taluka', taluka.id)} />
                                </>
                              )}
                            </div>
                          </div>

                          {/* Wards */}
                          {isTalukaOpen && (
                            <ul className="divide-y divide-divider border-t border-divider">
                              {(taluka.wards ?? []).length === 0 && (
                                <li className="px-4 py-2.5 text-sm text-ink-subtle sm:pl-12">No wards in this taluka yet.</li>
                              )}
                              {taluka.wards?.map((ward) => (
                                <li key={ward.id} className="group flex items-center gap-3 px-4 py-2 hover:bg-surface-alt sm:pl-12">
                                  <MapPin size={15} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-ink-subtle" />
                                  <span className="min-w-0 flex-1 truncate text-sm text-ink">{ward.name}</span>
                                  {locatedDot(ward.centroid_lat != null)}
                                  {coordinates(ward.centroid_lat, ward.centroid_lon)}
                                  <div className={rowActions}>
                                    <IconButton
                                      icon="edit"
                                      size="sm"
                                      label={`Edit ${ward.name}`}
                                      onClick={() => openEdit('ward', ward.id, ward.name, ward.ward_number, ward.centroid_lat, ward.centroid_lon, taluka.name, district.name)}
                                    />
                                    <IconButton icon="trash" size="sm" tone="danger" label={`Delete ${ward.name}`} onClick={() => handleDelete('ward', ward.id)} />
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            );
          })}
          <p className="flex items-center gap-2 text-caption text-ink-subtle">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" /> On the map
            <span className="ml-3 size-2 rounded-full bg-border-strong" aria-hidden="true" /> Not on the map yet
          </p>
        </div>
      )}
    </div>
  );
}

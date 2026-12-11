'use client';

import { useEffect, useEffectEvent, useId, useMemo, useState } from 'react';
import { formatWardLabel } from '@civic/domain';

import { useLocationCascade, useLocationTree } from '@/features/locations/locations.queries';

import Field, { CONTROL_CLASSES, borderClass } from './Field';
import { filterWards, isLevelShown, resolvePlaceValue } from './placePicker.utils';

/**
 * District → taluka → ward, as cascading selects, narrowed to what the signed-in admin may use.
 *
 * Built from the Admins form's cascade: one cached location tree, and picking a parent clears
 * the levels below it. `level` says how deep the choice goes, so the same picker serves a
 * ward (a worker's ward), a taluka or a district (an announcement's audience, an override).
 *
 * Controlled: `value` holds `{ districtId, talukaId, wardId }` and `onChange` receives the whole
 * next value. A value that only names its deepest level (a saved worker's `wardId`) shows its
 * district and taluka too, read from the tree.
 *
 * A level with a single option the admin may use is picked for them when it sits above `level`,
 * and at `level` itself when the choice is `required`: a ward admin never has to pick their own
 * district. An optional choice (a worker with no ward) is left empty.
 *
 * A taluka can hold hundreds of wards, so the ward select has a box that narrows it by name or
 * number once the list is long.
 *
 * @param {object} props
 * @param {'district'|'taluka'|'ward'} [props.level='ward'] the deepest level to pick
 * @param {Partial<import('./placePicker.utils').PlaceValue>} props.value
 * @param {(next: import('./placePicker.utils').PlaceValue) => void} props.onChange
 * @param {import('@civic/domain').LocationScope | null} [props.scope] usually the signed-in user
 * @param {boolean} [props.required=false] the place at `level` must be picked
 * @param {boolean} [props.disabled=false]
 * @param {{ district?: string, taluka?: string, ward?: string }} [props.errors] a message per level
 * @param {string} [props.emptyLabel] the empty choice at `level`, e.g. "No ward assigned"
 * @param {string} [props.className]
 */
export default function PlacePicker({
  level = 'ward',
  value,
  onChange,
  scope = null,
  required = false,
  disabled = false,
  errors = {},
  emptyLabel,
  className = '',
}) {
  const idPrefix = useId();
  const { tree } = useLocationTree();
  const resolved = useMemo(() => resolvePlaceValue(tree, value), [tree, value]);
  const { districts, talukas, wards, isPending, error } = useLocationCascade({
    districtId: resolved.districtId,
    talukaId: resolved.talukaId,
    scope,
  });
  const [wardQuery, setWardQuery] = useState('');

  // A level with one option is picked for the admin: always above `level`, and at `level` when
  // a choice is required. Each runs only once its parent is set, so they cascade a render apart.
  const onlyDistrictId = districts.length === 1 ? districts[0].id : '';
  const onlyTalukaId = talukas.length === 1 ? talukas[0].id : '';
  const onlyWardId = wards.length === 1 ? wards[0].id : '';
  const shouldPickDistrict = level !== 'district' || required;
  const shouldPickTaluka = level === 'ward' || (level === 'taluka' && required);
  const shouldPickWard = level === 'ward' && required;
  // An effect event, so a parent passing a fresh arrow each render does not re-run the picks.
  const pick = useEffectEvent((next) => onChange(next));
  useEffect(() => {
    if (!disabled && onlyDistrictId && !resolved.districtId && shouldPickDistrict) {
      pick({ districtId: onlyDistrictId, talukaId: '', wardId: '' });
    }
  }, [onlyDistrictId, resolved.districtId, disabled, shouldPickDistrict]);
  useEffect(() => {
    if (
      !disabled &&
      shouldPickTaluka &&
      onlyTalukaId &&
      resolved.districtId &&
      !resolved.talukaId
    ) {
      pick({ districtId: resolved.districtId, talukaId: onlyTalukaId, wardId: '' });
    }
  }, [onlyTalukaId, resolved.districtId, resolved.talukaId, disabled, shouldPickTaluka]);
  useEffect(() => {
    if (
      !disabled &&
      shouldPickWard &&
      onlyWardId &&
      resolved.talukaId &&
      !resolved.wardId
    ) {
      pick({ districtId: resolved.districtId, talukaId: resolved.talukaId, wardId: onlyWardId });
    }
  }, [onlyWardId, resolved.districtId, resolved.talukaId, resolved.wardId, disabled, shouldPickWard]);

  const loadError = error ? 'Could not load the area list. Reload to try again.' : undefined;
  const levelCount = level === 'ward' ? 3 : level === 'taluka' ? 2 : 1;
  const gridColumns = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' }[levelCount];
  const visibleWards = filterWards(wards, wardQuery, resolved.wardId);
  const isWardFilterShown = wards.length > WARD_FILTER_MIN_OPTIONS;

  const emptyLabelFor = (candidate, fallback) => (candidate === level && emptyLabel ? emptyLabel : fallback);

  return (
    <div className={`grid items-start gap-3 ${gridColumns} ${className}`}>
      <PlaceSelect
        id={`${idPrefix}-district`}
        label="District"
        value={resolved.districtId}
        onChange={(districtId) => onChange({ districtId, talukaId: '', wardId: '' })}
        options={districts.map((district) => ({ value: district.id, label: district.name }))}
        placeholder={emptyLabelFor('district', 'Select a district')}
        isLoading={isPending}
        isDisabled={disabled}
        isRequired={required}
        error={errors.district ?? loadError}
      />

      {isLevelShown('taluka', level) && (
        <PlaceSelect
          id={`${idPrefix}-taluka`}
          label="Taluka"
          value={resolved.talukaId}
          onChange={(talukaId) => onChange({ districtId: resolved.districtId, talukaId, wardId: '' })}
          options={talukas.map((taluka) => ({ value: taluka.id, label: taluka.name }))}
          placeholder={resolved.districtId ? emptyLabelFor('taluka', 'Select a taluka') : 'Pick a district first'}
          isLoading={isPending}
          isDisabled={disabled || !resolved.districtId}
          isRequired={required}
          error={errors.taluka}
        />
      )}

      {level === 'ward' && (
        <PlaceSelect
          id={`${idPrefix}-ward`}
          label="Ward"
          value={resolved.wardId}
          onChange={(wardId) => onChange({ ...resolved, wardId })}
          options={visibleWards.map((ward) => ({ value: ward.id, label: formatWardLabel(ward) }))}
          placeholder={resolved.talukaId ? emptyLabelFor('ward', 'Select a ward') : 'Pick a taluka first'}
          isLoading={isPending}
          isDisabled={disabled || !resolved.talukaId}
          isRequired={required}
          error={errors.ward}
          hint={
            isWardFilterShown && wardQuery && visibleWards.length === 0 ? 'No ward matches that name.' : undefined
          }
          filter={
            isWardFilterShown ? (
              <input
                type="search"
                value={wardQuery}
                onChange={(event) => setWardQuery(event.target.value)}
                disabled={disabled || !resolved.talukaId}
                placeholder={`Filter ${wards.length} wards by name or number`}
                aria-label="Filter wards"
                className={`${CONTROL_CLASSES} ${borderClass(false)} mb-2`}
              />
            ) : null
          }
        />
      )}
    </div>
  );
}

/** Below this many wards a plain select is quicker than typing. */
export const WARD_FILTER_MIN_OPTIONS = 12;

function PlaceSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  isLoading,
  isDisabled,
  isRequired,
  error,
  hint,
  filter = null,
}) {
  return (
    <Field label={label} htmlFor={id} required={isRequired} error={error} hint={hint}>
      {({ describedBy, invalid }) => (
        <div>
          {filter}
          <select
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={isDisabled || isLoading}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={`${CONTROL_CLASSES} ${borderClass(invalid)}`}
          >
            <option value="">{isLoading ? 'Loading…' : placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </Field>
  );
}

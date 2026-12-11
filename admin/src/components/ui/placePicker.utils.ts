/**
 * Pure helpers behind `PlacePicker`: what a district → taluka → ward choice means, read back
 * from the one cached location tree. Kept apart from the component so pages (the announcement
 * confirm, the override grant) can name a picked place without rendering the picker.
 */

import { formatWardLabel, type DistrictNode, type LocationLevel } from '@civic/domain';

export type PlaceLevel = LocationLevel;

/** The three ids a picker holds. An empty string means "not picked". */
export interface PlaceValue {
  districtId: string;
  talukaId: string;
  wardId: string;
}

export const EMPTY_PLACE: PlaceValue = { districtId: '', talukaId: '', wardId: '' };

/** Broadest first, so `PLACE_LEVELS.indexOf` compares how deep a level is. */
export const PLACE_LEVELS: readonly PlaceLevel[] = ['district', 'taluka', 'ward'];

/** True when `level` is at or above `deepest`, so the picker shows a select for it. */
export function isLevelShown(level: PlaceLevel, deepest: PlaceLevel): boolean {
  return PLACE_LEVELS.indexOf(level) <= PLACE_LEVELS.indexOf(deepest);
}

/**
 * The value with its parents filled in from the tree.
 *
 * A saved record usually stores only its own level (a worker keeps `ward_id`, an announcement
 * `taluka_id`), so a picker opened to edit it would show an empty district and taluka above
 * the saved ward. The deepest id that is set decides; an id not in the tree is left as it is.
 */
export function resolvePlaceValue(
  tree: readonly DistrictNode[],
  value: Partial<PlaceValue> | null | undefined,
): PlaceValue {
  const districtId = value?.districtId ?? '';
  const talukaId = value?.talukaId ?? '';
  const wardId = value?.wardId ?? '';

  if (wardId) {
    for (const district of tree) {
      for (const taluka of district.talukas) {
        if (taluka.wards.some((ward) => ward.id === wardId)) {
          return { districtId: district.id, talukaId: taluka.id, wardId };
        }
      }
    }
  }
  if (talukaId) {
    const district = tree.find((candidate) => candidate.talukas.some((taluka) => taluka.id === talukaId));
    if (district) return { districtId: district.id, talukaId, wardId };
  }
  return { districtId, talukaId, wardId };
}

/** The id picked at `level`, or an empty string. */
export function findPlaceId(value: Partial<PlaceValue> | null | undefined, level: PlaceLevel): string {
  if (!value) return '';
  if (level === 'ward') return value.wardId ?? '';
  if (level === 'taluka') return value.talukaId ?? '';
  return value.districtId ?? '';
}

/**
 * The name of the place picked at `level`, as people read it: "Raiya (Ward-2), Rajkot" for a
 * ward (ward names repeat across talukas), the plain name for a taluka or district. Null when
 * nothing is picked there or the id is not in the tree.
 */
export function describePlace(
  tree: readonly DistrictNode[],
  value: Partial<PlaceValue> | null | undefined,
  level: PlaceLevel,
): string | null {
  const resolved = resolvePlaceValue(tree, value);
  const district = tree.find((candidate) => candidate.id === resolved.districtId);
  if (level === 'district') return district?.name ?? null;
  const taluka = district?.talukas.find((candidate) => candidate.id === resolved.talukaId);
  if (level === 'taluka') return taluka?.name ?? null;
  const ward = taluka?.wards.find((candidate) => candidate.id === resolved.wardId);
  return ward ? `${formatWardLabel(ward)}, ${taluka?.name}` : null;
}

/**
 * The wards whose name or number contains `query`, ignoring case and spaces at either end.
 * The ward that is already picked always stays in the list, so filtering never blanks the
 * select's current choice.
 */
export function filterWards<Ward extends { id: string; name: string; ward_number: number }>(
  wards: readonly Ward[],
  query: string,
  selectedWardId = '',
): Ward[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...wards];
  return wards.filter(
    (ward) =>
      ward.id === selectedWardId ||
      ward.name.toLowerCase().includes(needle) ||
      String(ward.ward_number) === needle ||
      formatWardLabel(ward).toLowerCase().includes(needle),
  );
}

/**
 * The district → taluka → ward hierarchy, as both apps receive it from
 * `GET /api/v1/locations/tree`. Pure helpers only: fetching lives in each app.
 */

export interface LocationNode {
  id: string;
  name: string;
}

export interface WardNode extends LocationNode {
  ward_number: number;
}

export interface TalukaNode extends LocationNode {
  wards: WardNode[];
}

export interface DistrictNode extends LocationNode {
  talukas: TalukaNode[];
}

export type LocationLevel = 'district' | 'taluka' | 'ward';

/** The parts of a user that decide which locations they administer. */
export interface LocationScope {
  role?: string | null;
  district_id?: string | null;
  taluka_id?: string | null;
  ward_id?: string | null;
}

/**
 * Narrow one level of locations to what a scoped admin may pick.
 *
 * A super admin, a citizen or a worker sees everything. A district admin sees
 * their district; a taluka admin their district and taluka; a ward admin their
 * whole branch down to their ward. Below their pinned level everything shows.
 * This is presentation only: the backend rejects an out-of-scope id anyway, so
 * a bug here is a usability problem, not a security one.
 */
export function filterLocationsInScope<T extends LocationNode>(
  locations: readonly T[] | null | undefined,
  user: LocationScope | null | undefined,
  level: LocationLevel,
): T[] {
  const items = Array.isArray(locations) ? [...locations] : [];
  if (!user || !isScopedAdminRole(user.role)) return items;
  const pinnedId = {
    district: user.district_id,
    taluka: user.role === 'ward_admin' || user.role === 'taluka_admin' ? user.taluka_id : null,
    ward: user.role === 'ward_admin' ? user.ward_id : null,
  }[level];
  return pinnedId ? items.filter((location) => location.id === pinnedId) : items;
}

function isScopedAdminRole(role: string | null | undefined): boolean {
  return role === 'district_admin' || role === 'taluka_admin' || role === 'ward_admin';
}

/** The talukas of one district in the tree, or none when it is not there. */
export function findTalukas(tree: readonly DistrictNode[], districtId: string | null | undefined): TalukaNode[] {
  return tree.find((district) => district.id === districtId)?.talukas ?? [];
}

/** The wards of one taluka anywhere in the tree, or none when it is not there. */
export function findWards(tree: readonly DistrictNode[], talukaId: string | null | undefined): WardNode[] {
  for (const district of tree) {
    const taluka = district.talukas.find((candidate) => candidate.id === talukaId);
    if (taluka) return taluka.wards;
  }
  return [];
}

export interface WardPath {
  district: DistrictNode;
  taluka: TalukaNode;
  ward: WardNode;
}

/** The district and taluka a ward belongs to, or null for an unknown ward. */
export function findWardPath(tree: readonly DistrictNode[], wardId: string | null | undefined): WardPath | null {
  if (!wardId) return null;
  for (const district of tree) {
    for (const taluka of district.talukas) {
      const ward = taluka.wards.find((candidate) => candidate.id === wardId);
      if (ward) return { district, taluka, ward };
    }
  }
  return null;
}

/** "Raiya (Ward-2)": how a ward is named in every picker. */
export function formatWardLabel(ward: Pick<WardNode, 'name' | 'ward_number'>): string {
  return `${ward.name} (Ward-${ward.ward_number})`;
}

/**
 * The name of the unit a scoped admin runs: their district, taluka or ward.
 * Null for any other role, or when the unit is not in the tree.
 */
export function findScopeName(tree: readonly DistrictNode[], user: LocationScope | null | undefined): string | null {
  if (!user) return null;
  if (user.role === 'district_admin') {
    return tree.find((district) => district.id === user.district_id)?.name ?? null;
  }
  if (user.role === 'taluka_admin') {
    for (const district of tree) {
      const taluka = district.talukas.find((candidate) => candidate.id === user.taluka_id);
      if (taluka) return taluka.name;
    }
    return null;
  }
  if (user.role === 'ward_admin') return findWardPath(tree, user.ward_id)?.ward.name ?? null;
  return null;
}

/**
 * What a district → taluka → ward picker holds. Plain nodes, not tree nodes: the mobile app
 * loads one level at a time, so a picked district does not carry its talukas.
 */
export interface LocationSelection {
  district: LocationNode | null;
  taluka: LocationNode | null;
  ward: WardNode | null;
}

/** A taluka as `GET /api/v1/locations/districts/{id}/talukas` lists it. */
export interface TalukaListItem extends LocationNode {
  district_id: string;
}

/** A ward as `GET /api/v1/locations/talukas/{id}/wards` lists it. */
export interface WardListItem extends WardNode {
  taluka_id: string;
}

/** One level each, as loaded lazily: every district, one district's talukas, one taluka's wards. */
export interface LoadedLocationLevels {
  districts: readonly LocationNode[];
  talukas: readonly TalukaListItem[];
  wards: readonly WardListItem[];
}

/**
 * The nodes for a saved district, taluka and ward, for preselecting a picker from levels
 * loaded one at a time. A level that is unset, not loaded, or not under its parent comes back
 * null, and so does everything below it.
 */
export function pickLocationSelection(
  levels: LoadedLocationLevels,
  saved: Pick<LocationScope, 'district_id' | 'taluka_id' | 'ward_id'> | null | undefined,
): LocationSelection {
  const district = levels.districts.find((candidate) => candidate.id === saved?.district_id) ?? null;
  const taluka = district
    ? (levels.talukas.find((candidate) => candidate.id === saved?.taluka_id && candidate.district_id === district.id) ??
      null)
    : null;
  const ward = taluka
    ? (levels.wards.find((candidate) => candidate.id === saved?.ward_id && candidate.taluka_id === taluka.id) ?? null)
    : null;
  return { district, taluka, ward };
}

/** One match from `GET /api/v1/locations/suggest`, as far as finding a ward's parents needs. */
export interface LocationSuggestionMatch {
  type: LocationLevel;
  id: string;
  district_id?: string | null;
  taluka_id?: string | null;
}

/**
 * The district and taluka of a ward, read from name-search results that include it. A
 * citizen's profile stores only `ward_id`, and the API has no "one ward" route, so the app
 * searches by the ward's name and keeps the match with the same id. Null when the ward is not
 * among the results or they lack its parents.
 */
export function findWardParentIds(
  suggestions: readonly LocationSuggestionMatch[] | null | undefined,
  wardId: string | null | undefined,
): { district_id: string; taluka_id: string } | null {
  if (!wardId || !Array.isArray(suggestions)) return null;
  const match = suggestions.find((suggestion) => suggestion.type === 'ward' && suggestion.id === wardId);
  if (!match?.district_id || !match.taluka_id) return null;
  return { district_id: match.district_id, taluka_id: match.taluka_id };
}

/**
 * Districts, talukas and wards for the pickers, one level at a time (TanStack Query).
 *
 * The app used to load the whole tree (16,000+ wards) once into a module variable that nothing
 * ever cleared, so a place added in the console did not appear until the app was restarted,
 * not even after signing out and in. Now a picker loads every district, the talukas of the
 * district picked and the wards of the taluka picked. Each level is cached for
 * `LOCATION_STALE_TIME_MS`, and signing out clears the query cache, so the next sign-in loads
 * them again.
 */

import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  findWardParentIds,
  findWardPath,
  pickLocationSelection,
  type DistrictNode,
  type LocationNode,
  type LocationSelection,
  type TalukaListItem,
  type WardListItem,
} from '@civic/domain';

import { locationsApi } from './locations.api';

/** Places change rarely; an hour keeps a long session fresh without refetching per screen. */
const LOCATION_STALE_TIME_MS = 60 * 60 * 1000;

export const EMPTY_LOCATION_SELECTION: LocationSelection = { district: null, taluka: null, ward: null };

export const locationKeys = {
  all: ['locations'] as const,
  districts: () => ['locations', 'districts'] as const,
  talukas: (districtId: string) => ['locations', 'talukas', districtId] as const,
  wards: (talukaId: string) => ['locations', 'wards', talukaId] as const,
  tree: () => ['locations', 'tree'] as const,
  savedSelection: (saved: SavedLocation) =>
    ['locations', 'saved-selection', saved.ward_id ?? '', saved.taluka_id ?? '', saved.district_id ?? ''] as const,
};

const districtsQuery = () => ({
  queryKey: locationKeys.districts(),
  queryFn: () => locationsApi.listDistricts() as Promise<LocationNode[]>,
  staleTime: LOCATION_STALE_TIME_MS,
});

const talukasQuery = (districtId: string) => ({
  queryKey: locationKeys.talukas(districtId),
  queryFn: () => locationsApi.listTalukas(districtId) as Promise<TalukaListItem[]>,
  staleTime: LOCATION_STALE_TIME_MS,
});

const wardsQuery = (talukaId: string) => ({
  queryKey: locationKeys.wards(talukaId),
  queryFn: () => locationsApi.listWards(talukaId) as Promise<WardListItem[]>,
  staleTime: LOCATION_STALE_TIME_MS,
});

export function useDistricts({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ ...districtsQuery(), enabled });
}

/** The talukas of one district; nothing is fetched until a district is picked. */
export function useTalukas(districtId: string | null | undefined) {
  return useQuery({ ...talukasQuery(districtId ?? ''), enabled: Boolean(districtId) });
}

/** The wards of one taluka; nothing is fetched until a taluka is picked. */
export function useWards(talukaId: string | null | undefined) {
  return useQuery({ ...wardsQuery(talukaId ?? ''), enabled: Boolean(talukaId) });
}

/** A saved place: a profile's ids, or the nearest ward to a report (which knows its taluka). */
export interface SavedLocation {
  district_id?: string | null;
  taluka_id?: string | null;
  ward_id?: string | null;
  /** The ward's name, used to search for its parents when they are not known. */
  ward_name?: string | null;
}

/**
 * The district and taluka of a saved ward. A citizen's profile stores only the ward, and the
 * API has no "one ward" route, so this searches by the ward's name (within its taluka when that
 * is known) and keeps the match with the same id. Only when that fails, for a renamed ward,
 * does it fall back to the whole tree, once.
 */
async function findWardParents(
  queryClient: QueryClient,
  saved: SavedLocation,
): Promise<{ district_id: string; taluka_id: string } | null> {
  const wardName = saved.ward_name?.trim();
  if (wardName) {
    const suggestions = await locationsApi.suggest(wardName, {
      level: 'ward',
      talukaId: saved.taluka_id ?? undefined,
    });
    const parents = findWardParentIds(suggestions, saved.ward_id);
    if (parents) return parents;
  }
  const tree = await queryClient.fetchQuery({
    queryKey: locationKeys.tree(),
    // The generated response types and the domain's tree types describe the same JSON.
    queryFn: () => locationsApi.listTree() as Promise<DistrictNode[]>,
    staleTime: LOCATION_STALE_TIME_MS,
  });
  const path = findWardPath(tree, saved.ward_id);
  return path ? { district_id: path.district.id, taluka_id: path.taluka.id } : null;
}

/**
 * The picker nodes for a saved place: loads the districts, the district's talukas and the
 * taluka's wards (each cached, so the picker that opens next has them) and picks the saved
 * ones. Levels that cannot be found come back null.
 */
export async function fetchLocationSelection(queryClient: QueryClient, saved: SavedLocation): Promise<LocationSelection> {
  let districtId = saved.district_id ?? null;
  let talukaId = saved.taluka_id ?? null;
  if (saved.ward_id && (!districtId || !talukaId)) {
    const parents = await findWardParents(queryClient, saved);
    districtId = parents?.district_id ?? districtId;
    talukaId = parents?.taluka_id ?? talukaId;
  }
  if (!districtId) return EMPTY_LOCATION_SELECTION;
  const [districts, talukas, wards] = await Promise.all([
    queryClient.fetchQuery(districtsQuery()),
    queryClient.fetchQuery(talukasQuery(districtId)),
    talukaId ? queryClient.fetchQuery(wardsQuery(talukaId)) : Promise.resolve([] as WardListItem[]),
  ]);
  return pickLocationSelection(
    { districts, talukas, wards },
    { district_id: districtId, taluka_id: talukaId, ward_id: saved.ward_id ?? null },
  );
}

/** `fetchLocationSelection` as a query, for preselecting a picker from a profile. */
export function useSavedLocationSelection(saved: SavedLocation, { enabled = true }: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient();
  const hasSavedPlace = Boolean(saved.ward_id || saved.district_id);
  return useQuery({
    queryKey: locationKeys.savedSelection(saved),
    queryFn: () => fetchLocationSelection(queryClient, saved),
    enabled: enabled && hasSavedPlace,
    staleTime: LOCATION_STALE_TIME_MS,
  });
}

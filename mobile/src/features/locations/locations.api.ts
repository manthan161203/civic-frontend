/**
 * `/api/v1/locations` for the mobile app. Every function resolves to the
 * payload itself (the client unwraps the envelope) and rejects with an `ApiError`.
 */

import type {
  DistrictResponse,
  DistrictTreeResponse,
  GeocodedPlace,
  LocationLevel,
  LocationSuggestion,
  NearestWardResponse,
  TalukaResponse,
  WardResponse,
} from '@civic/api-types';

import { get } from '../../api/client';

/** How far from the reporter a ward's centre may be and still count as theirs. */
export const DEFAULT_NEARBY_RADIUS_KM = 10;
/** The most matches `/locations/suggest` returns. */
const SUGGESTION_LIMIT = 20;

export const locationsApi = {
  /** Places matching an address, through the backend's cached geocoder; call on submit only. */
  geocode: (query: string) =>
    get<GeocodedPlace[]>(`/api/v1/locations/geocode`, { params: { q: query } }),

  reverseGeocode: (latitude: number, longitude: number) =>
    get<GeocodedPlace | null>(`/api/v1/locations/reverse-geocode`, { params: { latitude, longitude } }),

  /** The whole tree (every ward). Only the fallback for finding a saved ward's parents. */
  listTree: () => get<DistrictTreeResponse[]>(`/api/v1/locations/tree`),

  listDistricts: () => get<DistrictResponse[]>(`/api/v1/locations/districts`),

  listTalukas: (districtId: string) =>
    get<TalukaResponse[]>(`/api/v1/locations/districts/${districtId}/talukas`),

  listWards: (talukaId: string) => get<WardResponse[]>(`/api/v1/locations/talukas/${talukaId}/wards`),

  /** Places whose name contains `query`, with their parents' ids; at most 20. */
  suggest: (query: string, { level, talukaId }: { level?: LocationLevel; talukaId?: string } = {}) =>
    get<LocationSuggestion[]>(`/api/v1/locations/suggest`, {
      params: { q: query, level, taluka_id: talukaId, limit: SUGGESTION_LIMIT },
    }),

  /** The ward nearest to a point, or null when none is within the radius. */
  findNearestWard: (latitude: number, longitude: number, radiusKm = DEFAULT_NEARBY_RADIUS_KM) =>
    get<NearestWardResponse | null>(`/api/v1/locations/nearby-ward`, {
      params: { latitude, longitude, radius_km: radiusKm },
    }),
};

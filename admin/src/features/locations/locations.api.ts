/**
 * `/api/v1/locations`: the district → taluka → ward hierarchy.
 *
 * Every function resolves to the payload itself (the client unwraps the
 * envelope) and rejects with an `ApiError`.
 */

import type {
  DistrictCreateRequest,
  DistrictResponse,
  DistrictTreeResponse,
  DistrictUpdateRequest,
  GeocodedPlace,
  LocationLevel,
  LocationSuggestion,
  TalukaCreateRequest,
  TalukaResponse,
  TalukaUpdateRequest,
  WardCreateRequest,
  WardResponse,
  WardUpdateRequest,
} from '@civic/api-types';

import { del, get, patch, post } from '@/api/http';


interface RequestConfig {
  signal?: AbortSignal;
}

export interface SuggestLocationsParams {
  searchText: string;
  level?: LocationLevel;
  districtId?: string | null;
  talukaId?: string | null;
  limit?: number;
}

export const locationsApi = {
  listTree: ({ signal }: RequestConfig = {}) =>
    get<DistrictTreeResponse[]>(`/api/v1/locations/tree`, { signal }),

  listDistricts: ({ signal }: RequestConfig = {}) =>
    get<DistrictResponse[]>(`/api/v1/locations/districts`, { signal }),

  listTalukas: (districtId: string, { signal }: RequestConfig = {}) =>
    get<TalukaResponse[]>(`/api/v1/locations/districts/${districtId}/talukas`, { signal }),

  listWards: (talukaId: string, { signal }: RequestConfig = {}) =>
    get<WardResponse[]>(`/api/v1/locations/talukas/${talukaId}/wards`, { signal }),

  /** Places matching an address, through the backend's cached geocoder; call on demand, never per keystroke. */
  geocode: (query: string, { signal }: RequestConfig = {}) =>
    get<GeocodedPlace[]>(`/api/v1/locations/geocode`, { params: { q: query }, signal }),

  reverseGeocode: (latitude: number, longitude: number, { signal }: RequestConfig = {}) =>
    get<GeocodedPlace | null>(`/api/v1/locations/reverse-geocode`, {
      params: { latitude, longitude },
      signal,
    }),

  suggest: ({ searchText, level, districtId, talukaId, limit = 8 }: SuggestLocationsParams) =>
    get<LocationSuggestion[]>(`/api/v1/locations/suggest`, {
      params: {
        q: searchText,
        level,
        district_id: districtId || undefined,
        taluka_id: talukaId || undefined,
        limit,
      },
    }),

  createDistrict: (body: DistrictCreateRequest) =>
    post<DistrictResponse>(`/api/v1/locations/districts`, body),

  updateDistrict: (districtId: string, body: DistrictUpdateRequest) =>
    patch<DistrictResponse>(`/api/v1/locations/districts/${districtId}`, body),

  deleteDistrict: (districtId: string) => del<null>(`/api/v1/locations/districts/${districtId}`),

  createTaluka: (districtId: string, body: TalukaCreateRequest) =>
    post<TalukaResponse>(`/api/v1/locations/districts/${districtId}/talukas`, body),

  updateTaluka: (talukaId: string, body: TalukaUpdateRequest) =>
    patch<TalukaResponse>(`/api/v1/locations/talukas/${talukaId}`, body),

  deleteTaluka: (talukaId: string) => del<null>(`/api/v1/locations/talukas/${talukaId}`),

  createWard: (talukaId: string, body: WardCreateRequest) =>
    post<WardResponse>(`/api/v1/locations/talukas/${talukaId}/wards`, body),

  updateWard: (wardId: string, body: WardUpdateRequest) =>
    patch<WardResponse>(`/api/v1/locations/wards/${wardId}`, body),

  deleteWard: (wardId: string) => del<null>(`/api/v1/locations/wards/${wardId}`),
};

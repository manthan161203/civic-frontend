'use client';

import { IS_GOOGLE_MAPS_ENABLED } from './civicMap.constants';
import {
  GoogleCivicMap,
  GoogleMapMarker,
  GoogleMapPopup,
  useGoogleMapCamera,
} from './GoogleCivicMap';
import {
  MapLibreCivicMap,
  MapLibreMapMarker,
  MapLibreMapPopup,
  useMapLibreCamera,
} from './MapLibreCivicMap';

/**
 * Every map in the console. Google Maps when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY and
 * NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID are set, MapLibre with free OpenFreeMap tiles otherwise.
 * The choice is fixed when the app is built, so a page always talks to one map library and
 * the hook below is the same function on every render.
 */

export type { CivicMapCamera, LatLng } from './civicMap.types';

export const CivicMap = IS_GOOGLE_MAPS_ENABLED ? GoogleCivicMap : MapLibreCivicMap;
export const MapMarker = IS_GOOGLE_MAPS_ENABLED ? GoogleMapMarker : MapLibreMapMarker;
export const MapPopup = IS_GOOGLE_MAPS_ENABLED ? GoogleMapPopup : MapLibreMapPopup;
/** Camera moves for the map these components sit inside; the same object until the map changes. */
export const useCivicMap = IS_GOOGLE_MAPS_ENABLED ? useGoogleMapCamera : useMapLibreCamera;

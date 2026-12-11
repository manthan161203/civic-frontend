'use client';

import { IS_GOOGLE_MAPS_ENABLED } from './civicMap.constants';
import {
  GoogleCivicMap,
  GoogleMapCircle,
  GoogleMapMarker,
  GoogleMapPopup,
  useGoogleMapCamera,
} from './GoogleCivicMap';
import {
  MapLibreCivicMap,
  MapLibreMapCircle,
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
/** A radius drawn on the ground, e.g. who a broadcast or a geofence reaches. */
export const MapCircle = IS_GOOGLE_MAPS_ENABLED ? GoogleMapCircle : MapLibreMapCircle;
/** Camera moves for the map these components sit inside; the same object until the map changes. */
export const useCivicMap = IS_GOOGLE_MAPS_ENABLED ? useGoogleMapCamera : useMapLibreCamera;

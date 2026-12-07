/**
 * The map on web, behind the same small API the screens use from react-native-maps on Android
 * and iOS (webMap/webMap.types.ts). Google Maps when EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY and
 * EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID are set; MapLibre with free OpenFreeMap tiles otherwise. The
 * choice is fixed when the bundle is built.
 */

import { GOOGLE_MAPS_MAP_ID, GOOGLE_MAPS_WEB_API_KEY } from '@/config/env';

import { GoogleMapView, GoogleMarker, GooglePolyline } from './webMap/GoogleWebMap';
import { MapLibreMapView, MapLibreMarker, MapLibrePolyline } from './webMap/MapLibreWebMap';

export { Callout } from './webMap/Callout';
export type { Coordinate, MapPressEvent, MapViewHandle, Region } from './webMap/webMap.types';

const IS_GOOGLE_MAPS_ENABLED = Boolean(GOOGLE_MAPS_WEB_API_KEY && GOOGLE_MAPS_MAP_ID);

const MapView = IS_GOOGLE_MAPS_ENABLED ? GoogleMapView : MapLibreMapView;
export default MapView;
export const Marker = IS_GOOGLE_MAPS_ENABLED ? GoogleMarker : MapLibreMarker;
export const Polyline = IS_GOOGLE_MAPS_ENABLED ? GooglePolyline : MapLibrePolyline;
export const PROVIDER_GOOGLE = 'google';

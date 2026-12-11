import type { Coordinate, MapPadding, MapPressEvent } from './webMap.types';

const FULL_CIRCLE_DEGREES = 360;
const MIN_ZOOM = 1;
const MAX_ZOOM = 18;
const ZOOM_WITHOUT_REGION = 6;

/** Gujarat, where the map opens when a screen gives no starting region. */
export const DEFAULT_CENTER = { latitude: 22.2587, longitude: 71.1924 };
export const ANIMATE_DEFAULT_MS = 500;
export const DEFAULT_POLYLINE_WIDTH = 3;

/** The web zoom level that shows about as much as a react-native-maps latitudeDelta. */
export function regionToZoom(latitudeDelta: number | undefined): number {
  if (!latitudeDelta) return ZOOM_WITHOUT_REGION;
  const zoom = Math.round(Math.log2(FULL_CIRCLE_DEGREES / Math.max(0.0001, latitudeDelta)));
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
}

export function toPressEvent(lat: number, lng: number): MapPressEvent {
  return { nativeEvent: { coordinate: { latitude: lat, longitude: lng } } };
}

/** The south-west and north-east corners around `coordinates`, or null when there are none. */
export function boundsOf(coordinates: readonly Coordinate[]): { south: number; west: number; north: number; east: number } | null {
  if (!coordinates.length) return null;
  const latitudes = coordinates.map((point) => point.latitude);
  const longitudes = coordinates.map((point) => point.longitude);
  return {
    south: Math.min(...latitudes),
    west: Math.min(...longitudes),
    north: Math.max(...latitudes),
    east: Math.max(...longitudes),
  };
}

export const NO_PADDING: MapPadding = { top: 0, right: 0, bottom: 0, left: 0 };

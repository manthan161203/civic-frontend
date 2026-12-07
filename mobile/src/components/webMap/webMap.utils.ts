import type { MapPressEvent } from './webMap.types';

const FULL_CIRCLE_DEGREES = 360;
const MIN_ZOOM = 1;
const MAX_ZOOM = 18;
const ZOOM_WITHOUT_REGION = 6;

/** Gujarat, where the map opens when a screen gives no starting region. */
export const DEFAULT_CENTER = { latitude: 22.2587, longitude: 71.1924 };
export const ANIMATE_DEFAULT_MS = 500;
export const DEFAULT_POLYLINE_COLOR = '#1d4ed8';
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

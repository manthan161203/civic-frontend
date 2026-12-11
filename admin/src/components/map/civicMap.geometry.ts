/**
 * Shapes drawn on the console's maps, computed once for both map libraries.
 */

import { colorsByScheme } from '@civic/ui-tokens';
import type { ResolvedTheme } from '@/lib/theme';

import type { LatLng } from './civicMap.types';

const EARTH_RADIUS_KM = 6371;
const CIRCLE_STEPS = 64;

/**
 * A closed ring of `[lng, lat]` points `radiusKm` from `center`, for a GeoJSON polygon. Points
 * are placed along great circles, so the ring stays round away from the equator.
 */
export function buildCircleRing(center: LatLng, radiusKm: number, steps = CIRCLE_STEPS): [number, number][] {
  const angularDistance = radiusKm / EARTH_RADIUS_KM;
  const latitude = (center.lat * Math.PI) / 180;
  const longitude = (center.lng * Math.PI) / 180;
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const bearing = (2 * Math.PI * i) / steps;
    const pointLatitude = Math.asin(
      Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing),
    );
    const pointLongitude =
      longitude +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
        Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(pointLatitude),
      );
    ring.push([(pointLongitude * 180) / Math.PI, (pointLatitude * 180) / Math.PI]);
  }
  return ring;
}

/** True when a circle can be drawn: a real centre and a radius above zero. */
export function isDrawableCircle(center: LatLng | null | undefined, radiusKm: number | null | undefined): boolean {
  return (
    Boolean(center) &&
    Number.isFinite(center?.lat) &&
    Number.isFinite(center?.lng) &&
    typeof radiusKm === 'number' &&
    Number.isFinite(radiusKm) &&
    radiusKm > 0
  );
}

/** The circle's outline and fill: the theme's primary colour, the fill faint enough to read through. */
export function getCircleStyle(theme: ResolvedTheme) {
  return { color: colorsByScheme[theme].primary, fillOpacity: 0.14, strokeWidth: 2 } as const;
}

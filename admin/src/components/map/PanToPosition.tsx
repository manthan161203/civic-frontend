'use client';

import { useEffect } from 'react';

import { useCivicMap } from './CivicMap';

interface PanToPositionProps {
  /** Null, or a latitude or longitude off the globe, leaves the camera where it is. */
  lat: number | null | undefined;
  lng: number | null | undefined;
  /** Zoom in to at least this when the map is further out. */
  minimumZoom?: number;
}

/** True for a real point on the globe; half-typed coordinates are not followed. */
export function isPannablePosition(lat: number | null | undefined, lng: number | null | undefined): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

/**
 * Keeps the map it sits in centred on a position the page holds, so coordinates typed into a
 * form move the map as a click on the map moves the form. Renders nothing.
 */
export default function PanToPosition({ lat, lng, minimumZoom }: PanToPositionProps) {
  const map = useCivicMap();
  useEffect(() => {
    if (!map.isReady || !isPannablePosition(lat, lng)) return;
    map.panTo({ lat: lat as number, lng: lng as number }, minimumZoom);
  }, [map, lat, lng, minimumZoom]);
  return null;
}

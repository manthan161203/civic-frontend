/** The MapLibre style used when Google Maps is not configured. */
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';

/** A browser key restricted to the Maps JavaScript API and the console's own sites. */
export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

/** Custom markers (AdvancedMarker) and the dark map style both need a Map ID. */
export const GOOGLE_MAPS_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || '';

/**
 * Google Maps when both values are set; otherwise MapLibre with OpenFreeMap tiles, which need
 * no key. A fresh clone, CI and a build without the Google values therefore still get a map.
 */
export const IS_GOOGLE_MAPS_ENABLED = Boolean(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_MAP_ID);

/** fitToPoints never zooms in further than this, so one point does not land at street level. */
export const FIT_MAX_ZOOM = 15;

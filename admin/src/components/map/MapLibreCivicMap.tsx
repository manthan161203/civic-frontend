'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { useMemo } from 'react';
import MapGL, {
  Marker,
  NavigationControl,
  Popup,
  useMap,
  type MarkerDragEvent,
} from 'react-map-gl/maplibre';

import { FIT_MAX_ZOOM, MAP_STYLE_URL } from './civicMap.constants';
import type {
  CivicMapCamera,
  CivicMapProps,
  LatLng,
  MapMarkerProps,
  MapPopupProps,
} from './civicMap.types';

/**
 * The console's maps when Google Maps is not configured: MapLibre with OpenFreeMap tiles, which
 * need no key and allow commercial use with attribution (openfreemap.org). The attribution
 * control stays on, as the tile and OpenStreetMap licences require. OpenFreeMap has no SLA;
 * MAP_STYLE_URL can point at a paid or self-hosted style without touching the pages.
 */

// Served from public/ by the repository's scripts/copy-maplibre-worker.mjs; see that file for why.
const MAPLIBRE_WORKER_PATH = '/maplibre/maplibre-gl-worker.mjs';

type MapLibreModule = typeof import('maplibre-gl');
let mapLibPromise: Promise<MapLibreModule> | undefined;

/** MapLibre, loaded once in the browser and pointed at its worker; nothing on the server. */
function loadMapLib(): Promise<MapLibreModule> | undefined {
  if (typeof window === 'undefined') return undefined;
  mapLibPromise ??= import('maplibre-gl').then((maplibre) => {
    maplibre.setWorkerUrl(`${MAPLIBRE_WORKER_PATH}?v=${maplibre.getVersion()}`);
    return maplibre;
  });
  return mapLibPromise;
}

export function MapLibreCivicMap({
  defaultCenter,
  defaultZoom,
  onClick,
  showControls = true,
  controlsPosition = 'top-right',
  scrollZoom = true,
  className,
  style,
  children,
}: CivicMapProps) {
  return (
    <MapGL
      scrollZoom={scrollZoom}
      mapLib={loadMapLib()}
      initialViewState={{
        latitude: defaultCenter.lat,
        longitude: defaultCenter.lng,
        zoom: defaultZoom,
      }}
      mapStyle={MAP_STYLE_URL}
      attributionControl={{ compact: true }}
      onClick={onClick ? (event) => onClick({ lat: event.lngLat.lat, lng: event.lngLat.lng }) : undefined}
      style={{ width: '100%', height: '100%', ...style }}
      cursor={onClick ? 'crosshair' : undefined}
    >
      {showControls && <NavigationControl position={controlsPosition} showCompass={false} />}
      <div className={className}>{children}</div>
    </MapGL>
  );
}

export function MapLibreMapMarker({
  position,
  onClick,
  draggable,
  onDragEnd,
  title,
  children,
}: MapMarkerProps) {
  return (
    <Marker
      latitude={position.lat}
      longitude={position.lng}
      anchor={children ? 'center' : 'bottom'}
      draggable={draggable}
      onDragEnd={
        onDragEnd
          ? (event: MarkerDragEvent) => onDragEnd({ lat: event.lngLat.lat, lng: event.lngLat.lng })
          : undefined
      }
      onClick={
        onClick
          ? (event) => {
              // A marker click is not also a click on the map beneath it.
              event.originalEvent.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      {children ? (
        <div title={title} role={onClick ? 'button' : undefined}>
          {children}
        </div>
      ) : undefined}
    </Marker>
  );
}

export function MapLibreMapPopup({ position, onClose, children }: MapPopupProps) {
  return (
    <Popup
      latitude={position.lat}
      longitude={position.lng}
      onClose={onClose}
      closeOnClick={false}
      anchor="bottom"
      offset={16}
      maxWidth="320px"
      // Themed in app/globals.css, to match the Google Maps popup card.
      className="civic-map-popup"
    >
      {children}
    </Popup>
  );
}

/** Camera moves for the map these components sit inside; the same object until the map changes. */
export function useMapLibreCamera(): CivicMapCamera {
  const { current: map } = useMap();
  return useMemo(
    () => ({
      isReady: Boolean(map),
      panTo(position: LatLng, minimumZoom?: number) {
        if (!map) return;
        const zoom = minimumZoom && map.getZoom() < minimumZoom ? minimumZoom : map.getZoom();
        map.flyTo({ center: [position.lng, position.lat], zoom });
      },
      fitToPoints(points: readonly LatLng[], padding = 50) {
        if (!map || points.length === 0) return;
        const lngs = points.map((point) => point.lng);
        const lats = points.map((point) => point.lat);
        map.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding, maxZoom: FIT_MAX_ZOOM },
        );
      },
    }),
    [map],
  );
}

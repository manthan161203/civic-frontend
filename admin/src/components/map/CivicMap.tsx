'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { useMemo, type CSSProperties, type ReactNode } from 'react';
import MapGL, {
  Marker,
  NavigationControl,
  Popup,
  useMap,
  type MarkerDragEvent,
} from 'react-map-gl/maplibre';

/**
 * Every map in the console: MapLibre with OpenFreeMap tiles, which need no key and allow
 * commercial use with attribution (openfreemap.org). The attribution control stays on, as the
 * tile and OpenStreetMap licences require. OpenFreeMap has no SLA; production can point
 * MAP_STYLE_URL at a paid or self-hosted style without touching the pages.
 *
 * Positions are `{ lat, lng }` throughout, as the pages already held them.
 */

export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';
const FIT_MAX_ZOOM = 15;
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

export interface LatLng {
  lat: number;
  lng: number;
}

interface CivicMapProps {
  defaultCenter: LatLng;
  defaultZoom: number;
  onClick?: (position: LatLng) => void;
  /** Hide the zoom buttons, for small inline maps. */
  showControls?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function CivicMap({
  defaultCenter,
  defaultZoom,
  onClick,
  showControls = true,
  className,
  style,
  children,
}: CivicMapProps) {
  return (
    <MapGL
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
      {showControls && <NavigationControl position="top-right" showCompass={false} />}
      <div className={className}>{children}</div>
    </MapGL>
  );
}

interface MapMarkerProps {
  position: LatLng;
  onClick?: () => void;
  draggable?: boolean;
  onDragEnd?: (position: LatLng) => void;
  title?: string;
  /** A custom marker; without one, MapLibre's default pin. */
  children?: ReactNode;
}

export function MapMarker({ position, onClick, draggable, onDragEnd, title, children }: MapMarkerProps) {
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

interface MapPopupProps {
  position: LatLng;
  onClose: () => void;
  children: ReactNode;
}

export function MapPopup({ position, onClose, children }: MapPopupProps) {
  return (
    <Popup
      latitude={position.lat}
      longitude={position.lng}
      onClose={onClose}
      closeOnClick={false}
      anchor="bottom"
      offset={16}
      maxWidth="320px"
    >
      {children}
    </Popup>
  );
}

/** Camera moves for the map these components sit inside; the same object until the map changes. */
export function useCivicMap() {
  const { current: map } = useMap();
  return useMemo(
    () => ({
      isReady: Boolean(map),
      /** Centre on ``position``, zooming in to ``minimumZoom`` if the map is further out. */
      panTo(position: LatLng, minimumZoom?: number) {
        if (!map) return;
        const zoom = minimumZoom && map.getZoom() < minimumZoom ? minimumZoom : map.getZoom();
        map.flyTo({ center: [position.lng, position.lat], zoom });
      },
      /** Frame every point, with ``padding`` pixels around them. */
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

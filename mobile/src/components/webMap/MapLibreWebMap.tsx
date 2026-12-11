/**
 * The web map when Google Maps is not configured: MapLibre with OpenFreeMap tiles (no key;
 * attribution shown), behind the same small API the screens use from react-native-maps on
 * Android and iOS (see webMap.types.ts).
 */

import 'maplibre-gl/dist/maplibre-gl.css';

import { useId, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import MapGL, {
  AttributionControl,
  GeolocateControl,
  Layer,
  Marker as MapLibreMarkerElement,
  NavigationControl,
  Popup,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';

import { useTheme } from '@/theme';

import { findCallout } from './Callout';
import type { MapViewProps, MarkerProps, PolylineProps } from './webMap.types';
import {
  ANIMATE_DEFAULT_MS,
  boundsOf,
  DEFAULT_CENTER,
  DEFAULT_POLYLINE_WIDTH,
  NO_PADDING,
  regionToZoom,
  toPressEvent,
} from './webMap.utils';

const MAP_STYLE_URL =
  process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';
// Served from public/ by the repository's scripts/copy-maplibre-worker.mjs; see that file for why.
const MAPLIBRE_WORKER_PATH = '/maplibre/maplibre-gl-worker.mjs';

type MapLibreModule = typeof import('maplibre-gl');
let mapLibPromise: Promise<MapLibreModule> | undefined;

function loadMapLib(): Promise<MapLibreModule> {
  mapLibPromise ??= import('maplibre-gl').then((maplibre) => {
    maplibre.setWorkerUrl(`${MAPLIBRE_WORKER_PATH}?v=${maplibre.getVersion()}`);
    return maplibre;
  });
  return mapLibPromise;
}

export function MapLibreMapView({
  ref,
  style,
  initialRegion,
  mapPadding,
  onPress,
  showsUserLocation,
  children,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);

  useImperativeHandle(
    ref,
    () => ({
      animateToRegion(region, durationMs = ANIMATE_DEFAULT_MS) {
        mapRef.current?.flyTo({
          center: [region.longitude, region.latitude],
          zoom: regionToZoom(region.latitudeDelta),
          duration: durationMs,
        });
      },
      fitToCoordinates(coordinates, options) {
        const bounds = boundsOf(coordinates);
        if (!bounds) return;
        mapRef.current?.fitBounds(
          [
            [bounds.west, bounds.south],
            [bounds.east, bounds.north],
          ],
          { padding: options?.edgePadding ?? NO_PADDING, duration: options?.animated === false ? 0 : ANIMATE_DEFAULT_MS },
        );
      },
    }),
    [],
  );

  return (
    <View style={[{ flex: 1 }, style]}>
      <MapGL
        ref={mapRef}
        mapLib={loadMapLib()}
        initialViewState={{
          latitude: initialRegion?.latitude ?? DEFAULT_CENTER.latitude,
          longitude: initialRegion?.longitude ?? DEFAULT_CENTER.longitude,
          zoom: regionToZoom(initialRegion?.latitudeDelta),
        }}
        mapStyle={MAP_STYLE_URL}
        attributionControl={false}
        onClick={onPress ? (event) => onPress(toPressEvent(event.lngLat.lat, event.lngLat.lng)) : undefined}
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" showCompass={false} style={{ marginTop: mapPadding?.top ?? 0 }} />
        {showsUserLocation && <GeolocateControl position="top-right" />}
        {/* OpenStreetMap's licence needs the attribution in view, so it moves above any card. */}
        <AttributionControl position="bottom-left" compact style={{ marginBottom: mapPadding?.bottom ?? 0 }} />
        {children}
      </MapGL>
    </View>
  );
}

export function MapLibreMarker({
  coordinate,
  title,
  description,
  pinColor,
  onPress,
  onCalloutPress,
  draggable,
  onDragEnd,
  children,
}: MarkerProps) {
  const theme = useTheme();
  const [isCalloutOpen, setIsCalloutOpen] = useState(false);
  const callout = findCallout(children);
  const hasCallout = Boolean(callout || title || description);
  const pressCallout = callout?.props.onPress ?? onCalloutPress;

  return (
    <>
      <MapLibreMarkerElement
        latitude={coordinate.latitude}
        longitude={coordinate.longitude}
        color={pinColor ?? theme.colors.primary}
        draggable={draggable}
        onDragEnd={
          onDragEnd ? (event) => onDragEnd(toPressEvent(event.lngLat.lat, event.lngLat.lng)) : undefined
        }
        onClick={(event) => {
          // A marker tap is not also a tap on the map beneath it.
          event.originalEvent.stopPropagation();
          onPress?.();
          if (hasCallout) setIsCalloutOpen((isOpen) => !isOpen);
        }}
      />
      {isCalloutOpen && (
        <Popup
          latitude={coordinate.latitude}
          longitude={coordinate.longitude}
          anchor="bottom"
          offset={36}
          closeOnClick={false}
          onClose={() => setIsCalloutOpen(false)}
          maxWidth="260px"
        >
          {/* In the app's type and colours; MapLibre's own popup styles only draw the box. */}
          <div
            role={pressCallout ? 'button' : undefined}
            onClick={pressCallout}
            style={{
              cursor: pressCallout ? 'pointer' : 'default',
              fontFamily: theme.fonts.regular.fontFamily,
              fontSize: theme.type.caption.fontSize,
              lineHeight: `${theme.type.caption.lineHeight}px`,
              color: theme.colors['ink-muted'],
            }}
          >
            {callout ? (
              callout.props.children
            ) : (
              <>
                {title && (
                  <div
                    style={{
                      fontFamily: theme.fonts.bold.fontFamily,
                      fontSize: theme.type.label.fontSize,
                      color: theme.colors.ink,
                    }}
                  >
                    {title}
                  </div>
                )}
                {description && <div>{description}</div>}
              </>
            )}
          </div>
        </Popup>
      )}
    </>
  );
}

export function MapLibrePolyline({
  coordinates,
  strokeColor,
  strokeWidth = DEFAULT_POLYLINE_WIDTH,
}: PolylineProps) {
  const theme = useTheme();
  const lineColor = strokeColor ?? theme.colors.primary;
  const sourceId = `polyline-${useId()}`;
  return (
    <Source
      id={sourceId}
      type="geojson"
      data={{
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: coordinates.map((point) => [point.longitude, point.latitude]),
        },
      }}
    >
      <Layer
        id={`${sourceId}-line`}
        type="line"
        paint={{ 'line-color': lineColor, 'line-width': strokeWidth }}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
      />
    </Source>
  );
}

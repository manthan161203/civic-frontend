/**
 * The web map when Google Maps is not configured: MapLibre with OpenFreeMap tiles (no key;
 * attribution shown), behind the same small API the screens use from react-native-maps on
 * Android and iOS (see webMap.types.ts).
 */

import 'maplibre-gl/dist/maplibre-gl.css';

import { useId, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import MapGL, {
  GeolocateControl,
  Layer,
  Marker as MapLibreMarkerElement,
  NavigationControl,
  Popup,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';

import { findCallout } from './Callout';
import type { MapViewProps, MarkerProps, PolylineProps } from './webMap.types';
import {
  ANIMATE_DEFAULT_MS,
  DEFAULT_CENTER,
  DEFAULT_POLYLINE_COLOR,
  DEFAULT_POLYLINE_WIDTH,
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
        attributionControl={{ compact: true }}
        onClick={onPress ? (event) => onPress(toPressEvent(event.lngLat.lat, event.lngLat.lng)) : undefined}
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        {showsUserLocation && <GeolocateControl position="top-right" />}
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
  const [isCalloutOpen, setIsCalloutOpen] = useState(false);
  const callout = findCallout(children);
  const hasCallout = Boolean(callout || title || description);
  const pressCallout = callout?.props.onPress ?? onCalloutPress;

  return (
    <>
      <MapLibreMarkerElement
        latitude={coordinate.latitude}
        longitude={coordinate.longitude}
        color={pinColor}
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
          <div
            role={pressCallout ? 'button' : undefined}
            onClick={pressCallout}
            style={{ cursor: pressCallout ? 'pointer' : 'default' }}
          >
            {callout ? (
              callout.props.children
            ) : (
              <>
                {title && <strong>{title}</strong>}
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
  strokeColor = DEFAULT_POLYLINE_COLOR,
  strokeWidth = DEFAULT_POLYLINE_WIDTH,
}: PolylineProps) {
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
        paint={{ 'line-color': strokeColor, 'line-width': strokeWidth }}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
      />
    </Source>
  );
}

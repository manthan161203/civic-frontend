/**
 * The map on web: MapLibre with OpenFreeMap tiles (no key; attribution shown), behind the
 * same small API the screens use from react-native-maps on Android and iOS: MapView with
 * `initialRegion`, `onPress` and a ref with `animateToRegion`; Marker with `coordinate`,
 * `pinColor`, a title or Callout shown on tap, and dragging; Polyline.
 *
 * Web used to show "Map view is not available on web", or a Leaflet map on one screen.
 */

import 'maplibre-gl/dist/maplibre-gl.css';

import {
  Children,
  isValidElement,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import MapGL, {
  GeolocateControl,
  Layer,
  Marker as MapLibreMarker,
  NavigationControl,
  Popup,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';

export const MAP_STYLE_URL =
  process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';
// Served from public/ by the repository's scripts/copy-maplibre-worker.mjs; see that file for why.
const MAPLIBRE_WORKER_PATH = '/maplibre/maplibre-gl-worker.mjs';
const FULL_CIRCLE_DEGREES = 360;
const MIN_ZOOM = 1;
const MAX_ZOOM = 18;
const ANIMATE_DEFAULT_MS = 500;

type MapLibreModule = typeof import('maplibre-gl');
let mapLibPromise: Promise<MapLibreModule> | undefined;

function loadMapLib(): Promise<MapLibreModule> {
  mapLibPromise ??= import('maplibre-gl').then((maplibre) => {
    maplibre.setWorkerUrl(`${MAPLIBRE_WORKER_PATH}?v=${maplibre.getVersion()}`);
    return maplibre;
  });
  return mapLibPromise;
}

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface Region extends Coordinate {
  latitudeDelta: number;
  longitudeDelta: number;
}

/** The event shape react-native-maps hands to onPress and onDragEnd. */
export interface MapPressEvent {
  nativeEvent: { coordinate: Coordinate };
}

export interface MapViewHandle {
  animateToRegion(region: Region, durationMs?: number): void;
}

function regionToZoom(latitudeDelta: number | undefined): number {
  if (!latitudeDelta) return 6;
  const zoom = Math.round(Math.log2(FULL_CIRCLE_DEGREES / Math.max(0.0001, latitudeDelta)));
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
}

function toPressEvent(lat: number, lng: number): MapPressEvent {
  return { nativeEvent: { coordinate: { latitude: lat, longitude: lng } } };
}

interface MapViewProps {
  ref?: Ref<MapViewHandle>;
  style?: StyleProp<ViewStyle>;
  initialRegion?: Region;
  onPress?: (event: MapPressEvent) => void;
  showsUserLocation?: boolean;
  /** Accepted for parity with react-native-maps; web always uses MapLibre. */
  provider?: string;
  children?: ReactNode;
}

export default function MapView({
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
          latitude: initialRegion?.latitude ?? 22.2587,
          longitude: initialRegion?.longitude ?? 71.1924,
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

interface CalloutProps {
  onPress?: () => void;
  children?: ReactNode;
}

/** The content shown when a marker is tapped; rendered by its Marker. */
export function Callout({ children }: CalloutProps) {
  return <>{children}</>;
}

interface MarkerProps {
  coordinate: Coordinate;
  title?: string;
  description?: string;
  pinColor?: string;
  onPress?: () => void;
  onCalloutPress?: () => void;
  draggable?: boolean;
  onDragEnd?: (event: MapPressEvent) => void;
  children?: ReactNode;
}

export function Marker({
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
  const callout = Children.toArray(children).find(
    (child): child is ReactElement<CalloutProps> => isValidElement(child) && child.type === Callout,
  );
  const hasCallout = Boolean(callout || title || description);
  const pressCallout = callout?.props.onPress ?? onCalloutPress;

  return (
    <>
      <MapLibreMarker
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

interface PolylineProps {
  coordinates: Coordinate[];
  strokeColor?: string;
  strokeWidth?: number;
}

export function Polyline({ coordinates, strokeColor = '#1d4ed8', strokeWidth = 3 }: PolylineProps) {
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

export const PROVIDER_GOOGLE = 'google';

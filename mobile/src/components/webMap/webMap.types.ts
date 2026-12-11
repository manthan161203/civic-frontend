import type { ReactNode, Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * The small part of the react-native-maps API the screens use, which both web maps
 * (MapLibre and Google) implement.
 */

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

/** As react-native-maps takes it for `fitToCoordinates`. */
export interface FitToCoordinatesOptions {
  edgePadding?: MapPadding;
  animated?: boolean;
}

export interface MapViewHandle {
  animateToRegion(region: Region, durationMs?: number): void;
  /** Moves and zooms the camera so every coordinate is in view, inside `edgePadding`. */
  fitToCoordinates(coordinates: Coordinate[], options?: FitToCoordinatesOptions): void;
}

/** Space a screen draws over the map's edges, as react-native-maps takes it. */
export interface MapPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface MapViewProps {
  ref?: Ref<MapViewHandle>;
  style?: StyleProp<ViewStyle>;
  initialRegion?: Region;
  /** Keeps the map's own controls and attribution clear of cards drawn over it. */
  mapPadding?: MapPadding;
  onPress?: (event: MapPressEvent) => void;
  showsUserLocation?: boolean;
  /** Accepted for parity with react-native-maps; the web map is chosen by configuration. */
  provider?: string;
  children?: ReactNode;
}

export interface CalloutProps {
  onPress?: () => void;
  children?: ReactNode;
}

export interface MarkerProps {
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

export interface PolylineProps {
  coordinates: Coordinate[];
  strokeColor?: string;
  strokeWidth?: number;
}

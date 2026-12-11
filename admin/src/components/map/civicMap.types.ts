import type { CSSProperties, ReactNode } from 'react';

/** Positions are `{ lat, lng }` throughout, as the pages already held them. */
export interface LatLng {
  lat: number;
  lng: number;
}

export type MapControlsPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface CivicMapProps {
  defaultCenter: LatLng;
  defaultZoom: number;
  onClick?: (position: LatLng) => void;
  /** Hide the zoom buttons, for small inline maps. */
  showControls?: boolean;
  /** Where the zoom buttons sit; pages with a panel over one corner move them. */
  controlsPosition?: MapControlsPosition;
  /**
   * Whether the scroll wheel zooms the map (the default). Turn it off for a map inside a
   * scrolling panel, so scrolling over it moves the panel; Google then asks for Ctrl + scroll.
   */
  scrollZoom?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface MapMarkerProps {
  position: LatLng;
  onClick?: () => void;
  draggable?: boolean;
  onDragEnd?: (position: LatLng) => void;
  title?: string;
  /** A custom marker; without one, the map's default pin. */
  children?: ReactNode;
}

export interface MapPopupProps {
  position: LatLng;
  onClose: () => void;
  children: ReactNode;
}

/** A circle on the ground, e.g. the area a broadcast or a geofence reaches. */
export interface MapCircleProps {
  center: LatLng;
  radiusKm: number;
}

/** Camera moves for the map a component sits inside. */
export interface CivicMapCamera {
  isReady: boolean;
  /** Centre on `position`, zooming in to `minimumZoom` if the map is further out. */
  panTo(position: LatLng, minimumZoom?: number): void;
  /** Frame every point, with `padding` pixels around them. */
  fitToPoints(points: readonly LatLng[], padding?: number): void;
}

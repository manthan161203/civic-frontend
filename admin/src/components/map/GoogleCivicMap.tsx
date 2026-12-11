'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  APIProvider,
  ColorScheme,
  ControlPosition,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';

import IconButton from '@/components/ui/IconButton';

import { FIT_MAX_ZOOM, GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from './civicMap.constants';
import { getCircleStyle, isDrawableCircle } from './civicMap.geometry';
import type {
  CivicMapCamera,
  CivicMapProps,
  LatLng,
  MapCircleProps,
  MapControlsPosition,
  MapMarkerProps,
  MapPopupProps,
} from './civicMap.types';
import { useDocumentTheme } from './useDocumentTheme';

/**
 * The console's maps on Google Maps, used when the browser key and Map ID are both set
 * (civicMap.constants.ts). The pages see the same components and props as on MapLibre.
 */

/** The zoom buttons' corner, in Google's terms. */
// vis.gl's ControlPosition copies Google's numbers (TOP_LEFT 1, TOP_RIGHT 3, BOTTOM_LEFT 10,
// BOTTOM_RIGHT 12), but its type also lists newer logical positions the map options' type does not.
const CONTROL_POSITIONS: Record<MapControlsPosition, google.maps.ControlPosition> = {
  'top-left': ControlPosition.TOP_LEFT as google.maps.ControlPosition,
  'top-right': ControlPosition.TOP_RIGHT as google.maps.ControlPosition,
  'bottom-left': ControlPosition.BOTTOM_LEFT as google.maps.ControlPosition,
  'bottom-right': ControlPosition.BOTTOM_RIGHT as google.maps.ControlPosition,
};

// Popups sit above every marker, whatever order React mounted them in.
const POPUP_Z_INDEX = 1000;

export function GoogleCivicMap({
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
  const theme = useDocumentTheme();
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
      <GoogleMap
        // Google fixes the colour scheme when it creates the map, so a theme change makes a new one.
        key={theme}
        mapId={GOOGLE_MAPS_MAP_ID}
        colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
        defaultCenter={defaultCenter}
        defaultZoom={defaultZoom}
        disableDefaultUI
        zoomControl={showControls}
        zoomControlOptions={{ position: CONTROL_POSITIONS[controlsPosition] }}
        clickableIcons={false}
        // Scroll zooms the map, as it does on MapLibre, instead of asking for Ctrl + scroll; a map
        // inside a scrolling panel turns that off and lets the scroll reach the panel.
        gestureHandling={scrollZoom ? 'greedy' : 'cooperative'}
        draggableCursor={onClick ? 'crosshair' : undefined}
        onClick={
          onClick
            ? (event) => {
                const position = event.detail.latLng;
                if (position) onClick({ lat: position.lat, lng: position.lng });
              }
            : undefined
        }
        className={className}
        style={{ width: '100%', height: '100%', ...style }}
      >
        {children}
      </GoogleMap>
    </APIProvider>
  );
}

export function GoogleMapMarker({
  position,
  onClick,
  draggable,
  onDragEnd,
  title,
  children,
}: MapMarkerProps) {
  return (
    <AdvancedMarker
      position={position}
      title={title}
      draggable={draggable}
      clickable={Boolean(onClick)}
      anchorPoint={children ? AdvancedMarkerAnchorPoint.CENTER : AdvancedMarkerAnchorPoint.BOTTOM_CENTER}
      onClick={onClick ? () => onClick() : undefined}
      onDragEnd={
        onDragEnd
          ? (event) => {
              if (event.latLng) onDragEnd({ lat: event.latLng.lat(), lng: event.latLng.lng() });
            }
          : undefined
      }
    >
      {children}
    </AdvancedMarker>
  );
}

/**
 * A card above the point, drawn with the console's own tokens. Google's InfoWindow is always
 * white, which would put the pages' theme-coloured text on white in dark mode.
 */
export function GoogleMapPopup({ position, onClose, children }: MapPopupProps) {
  return (
    <AdvancedMarker
      position={position}
      anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM_CENTER}
      zIndex={POPUP_Z_INDEX}
      // Google turns off pointer events in a marker that is not clickable, which would leave the
      // close button and anything the page puts in the card dead.
      clickable
    >
      <div className="relative mb-4 max-w-80 rounded-card border border-border bg-surface-raised py-3.5 pl-4 pr-11 text-ink shadow-elevation-3">
        <div className="absolute right-2 top-2">
          <IconButton icon="close" label="Close" size="sm" tone="soft" onClick={onClose} />
        </div>
        {children}
      </div>
    </AdvancedMarker>
  );
}

/**
 * A circle on the map. vis.gl has no circle component, so this keeps one `google.maps.Circle`
 * for the map it sits in, moved and resized as the props change and removed on unmount.
 */
export function GoogleMapCircle({ center, radiusKm }: MapCircleProps) {
  const map = useMap();
  const theme = useDocumentTheme();
  const circleRef = useRef<google.maps.Circle | null>(null);
  const isDrawable = isDrawableCircle(center, radiusKm);

  useEffect(() => {
    if (!map) return undefined;
    const circle = new google.maps.Circle({ map, clickable: false });
    circleRef.current = circle;
    return () => {
      circle.setMap(null);
      circleRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const circle = circleRef.current;
    if (!circle) return;
    const style = getCircleStyle(theme);
    circle.setOptions({
      center,
      radius: radiusKm * 1000,
      visible: isDrawable,
      strokeColor: style.color,
      strokeWeight: style.strokeWidth,
      fillColor: style.color,
      fillOpacity: style.fillOpacity,
    });
  }, [map, center, radiusKm, isDrawable, theme]);

  return null;
}

/** Camera moves for the map these components sit inside; the same object until the map changes. */
export function useGoogleMapCamera(): CivicMapCamera {
  const map = useMap();
  return useMemo(
    () => ({
      isReady: Boolean(map),
      panTo(position: LatLng, minimumZoom?: number) {
        if (!map) return;
        map.panTo(position);
        const zoom = map.getZoom();
        if (minimumZoom && (zoom === undefined || zoom < minimumZoom)) map.setZoom(minimumZoom);
      },
      fitToPoints(points: readonly LatLng[], padding = 50) {
        if (!map || points.length === 0) return;
        const bounds = new google.maps.LatLngBounds();
        for (const point of points) bounds.extend(point);
        map.fitBounds(bounds, padding);
        // fitBounds has no maximum zoom, so cap it once the camera has settled.
        google.maps.event.addListenerOnce(map, 'idle', () => {
          const zoom = map.getZoom();
          if (zoom !== undefined && zoom > FIT_MAX_ZOOM) map.setZoom(FIT_MAX_ZOOM);
        });
      },
    }),
    [map],
  );
}

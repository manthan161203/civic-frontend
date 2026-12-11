/**
 * The web map on Google Maps, used when the web key and Map ID are both set (see
 * `src/config/env.js`). It implements the same react-native-maps subset as the MapLibre map
 * (webMap.types.ts), so the screens do not know which one they got.
 */

import { useImperativeHandle, useState, type Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  APIProvider,
  ColorScheme,
  ControlPosition,
  Map as GoogleMap,
  MapControl,
  Pin,
  Polyline as GooglePolylineElement,
  useMap,
} from '@vis.gl/react-google-maps';

import Icon from '@/components/ui/Icon';
import { GOOGLE_MAPS_MAP_ID, GOOGLE_MAPS_WEB_API_KEY } from '@/config/env';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { logger } from '@/utils/logger';

import { findCallout } from './Callout';
import type { MapViewHandle, MapViewProps, MarkerProps, PolylineProps } from './webMap.types';
import {
  boundsOf,
  DEFAULT_CENTER,
  DEFAULT_POLYLINE_WIDTH,
  NO_PADDING,
  regionToZoom,
  toPressEvent,
} from './webMap.utils';

// Callouts sit above every marker, whatever order React mounted them in.
const CALLOUT_Z_INDEX = 1000;
const CALLOUT_MAX_WIDTH = 260;
const USER_LOCATION_ZOOM = 15;
const CONTROL_ICON_SIZE = 20;
const CONTROL_SIZE = 48;
const CLOSE_ICON_SIZE = 16;

/** Gives the screen's ref the map's camera, once Google has created the map. */
function CameraHandle({ handleRef }: { handleRef?: Ref<MapViewHandle> }) {
  const map = useMap();
  useImperativeHandle(
    handleRef,
    () => ({
      // Google animates panTo itself and takes no duration, so durationMs is not used here.
      animateToRegion(region) {
        if (!map) return;
        map.panTo({ lat: region.latitude, lng: region.longitude });
        map.setZoom(regionToZoom(region.latitudeDelta));
      },
      fitToCoordinates(coordinates, options) {
        const bounds = boundsOf(coordinates);
        if (!map || !bounds) return;
        map.fitBounds(bounds, options?.edgePadding ?? NO_PADDING);
      },
    }),
    [map],
  );
  return null;
}

/**
 * A "show my location" button and a dot at the result, as MapLibre's GeolocateControl gives.
 * The browser asks for permission only when the button is pressed, never when the map opens.
 */
function UserLocationControl({ topOffset }: { topOffset: number }) {
  const map = useMap();
  const theme = useTheme();
  const t = useT();
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);

  const showUserLocation = () => {
    if (!navigator.geolocation) {
      logger.warn('GoogleWebMap', 'This browser cannot report a location');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserPosition(point);
        if (!map) return;
        map.panTo(point);
        const zoom = map.getZoom();
        if (zoom === undefined || zoom < USER_LOCATION_ZOOM) map.setZoom(USER_LOCATION_ZOOM);
      },
      (error) => logger.warn('GoogleWebMap', 'Location unavailable', error),
    );
  };

  return (
    <>
      <MapControl position={ControlPosition.RIGHT_TOP}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('components.map.showMyLocation')}
          onPress={showUserLocation}
          style={{
            margin: theme.space[2],
            marginTop: theme.space[2] + topOffset,
            width: CONTROL_SIZE,
            height: CONTROL_SIZE,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radius.sm,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors['surface-raised'],
            ...theme.elevation[2],
          }}
        >
          <Icon name="locate" size={CONTROL_ICON_SIZE} color={theme.colors.ink} />
        </Pressable>
      </MapControl>
      {userPosition && (
        <AdvancedMarker
          position={userPosition}
          anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
          title={t('components.map.youAreHere')}
        >
          <View
            style={{
              width: theme.space[4],
              height: theme.space[4],
              borderRadius: theme.space[4] / 2,
              borderWidth: theme.space[0.5],
              borderColor: theme.colors.surface,
              backgroundColor: theme.colors.primary,
            }}
          />
        </AdvancedMarker>
      )}
    </>
  );
}

export function GoogleMapView({
  ref,
  style,
  initialRegion,
  mapPadding,
  onPress,
  showsUserLocation,
  children,
}: MapViewProps) {
  const theme = useTheme();
  // With a card over the bottom of the map, the zoom buttons move up to the middle.
  const hasBottomCard = (mapPadding?.bottom ?? 0) > 0;
  return (
    <View style={[{ flex: 1 }, style]}>
      <APIProvider apiKey={GOOGLE_MAPS_WEB_API_KEY}>
        <GoogleMap
          // Google fixes the colour scheme when it creates the map, so a theme change makes a new one.
          key={theme.scheme}
          mapId={GOOGLE_MAPS_MAP_ID}
          colorScheme={theme.scheme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
          defaultCenter={{
            lat: initialRegion?.latitude ?? DEFAULT_CENTER.latitude,
            lng: initialRegion?.longitude ?? DEFAULT_CENTER.longitude,
          }}
          defaultZoom={regionToZoom(initialRegion?.latitudeDelta)}
          disableDefaultUI
          zoomControl
          zoomControlOptions={hasBottomCard ? { position: ControlPosition.RIGHT_CENTER } : undefined}
          clickableIcons={false}
          // One finger pans the map, as on the phone, instead of asking for two.
          gestureHandling="greedy"
          onClick={
            onPress
              ? (event) => {
                  const position = event.detail.latLng;
                  if (position) onPress(toPressEvent(position.lat, position.lng));
                }
              : undefined
          }
          style={{ width: '100%', height: '100%' }}
        >
          <CameraHandle handleRef={ref} />
          {showsUserLocation && <UserLocationControl topOffset={mapPadding?.top ?? 0} />}
          {children}
        </GoogleMap>
      </APIProvider>
    </View>
  );
}

export function GoogleMarker({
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
  const t = useT();
  const [isCalloutOpen, setIsCalloutOpen] = useState(false);
  const callout = findCallout(children);
  const hasCallout = Boolean(callout || title || description);
  const pressCallout = callout?.props.onPress ?? onCalloutPress;
  const position = { lat: coordinate.latitude, lng: coordinate.longitude };

  return (
    <>
      <AdvancedMarker
        position={position}
        title={title}
        draggable={draggable}
        clickable
        onClick={() => {
          onPress?.();
          if (hasCallout) setIsCalloutOpen((isOpen) => !isOpen);
        }}
        onDragEnd={
          onDragEnd
            ? (event) => {
                if (event.latLng) onDragEnd(toPressEvent(event.latLng.lat(), event.latLng.lng()));
              }
            : undefined
        }
      >
        <Pin
          background={pinColor ?? theme.colors.primary}
          borderColor={pinColor ?? theme.colors.primary}
          glyphColor={theme.colors.surface}
        />
      </AdvancedMarker>
      {isCalloutOpen && (
        <AdvancedMarker
          position={position}
          anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM_CENTER}
          zIndex={CALLOUT_Z_INDEX}
          // Google turns off pointer events in a marker that is not clickable, which would leave
          // the close button and the callout's own press handler dead.
          clickable
        >
          {/* A card in the app's own colours; Google's InfoWindow is always white. */}
          <View
            style={{
              marginBottom: theme.space[12],
              maxWidth: CALLOUT_MAX_WIDTH,
              padding: theme.space[3],
              paddingRight: theme.space[8],
              borderRadius: theme.radius.lg,
              borderWidth: 1,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors['surface-raised'],
              ...theme.elevation[2],
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.actions.close')}
              onPress={() => setIsCalloutOpen(false)}
              hitSlop={theme.space[2]}
              style={{ position: 'absolute', top: theme.space[1], right: theme.space[1], padding: theme.space[1] }}
            >
              <Icon name="close" size={CLOSE_ICON_SIZE} color={theme.colors['ink-muted']} />
            </Pressable>
            <Pressable
              disabled={!pressCallout}
              onPress={pressCallout}
              accessibilityRole={pressCallout ? 'button' : undefined}
            >
              {callout ? (
                callout.props.children
              ) : (
                <>
                  {title && <Text style={[theme.type.label, theme.fonts.bold, { color: theme.colors.ink }]}>{title}</Text>}
                  {description && (
                    <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>
                      {description}
                    </Text>
                  )}
                </>
              )}
            </Pressable>
          </View>
        </AdvancedMarker>
      )}
    </>
  );
}

export function GooglePolyline({
  coordinates,
  strokeColor,
  strokeWidth = DEFAULT_POLYLINE_WIDTH,
}: PolylineProps) {
  const theme = useTheme();
  const lineColor = strokeColor ?? theme.colors.primary;
  return (
    <GooglePolylineElement
      path={coordinates.map((point) => ({ lat: point.latitude, lng: point.longitude }))}
      strokeColor={lineColor}
      strokeWeight={strokeWidth}
    />
  );
}

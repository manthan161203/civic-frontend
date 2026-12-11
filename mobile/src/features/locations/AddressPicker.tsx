/**
 * Pick a point on the map: search an address, use the phone's location, or
 * tap and drag the pin. Every change reports the coordinates, and the address
 * the point resolves to when the geocoder knows one.
 *
 * The profile screen had two copies of this and setup a third.
 */

import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';

import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/PlatformMap';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import IconButton from '../../components/ui/IconButton';
import { useT } from '@/i18n';
import { haptics } from '../../lib/haptics';
import { useTheme, withAlpha } from '../../theme';
import { notify, notifyError } from '../../lib/notify';
import { findAddressAt } from './geocoding.utils';
import { locationsApi } from './locations.api';

/** Gujarat, roughly centred, for a map with no point yet. */
const DEFAULT_CENTER = { latitude: 22.2587, longitude: 71.1924 };
const CLOSE_ZOOM_DELTA = 0.005;
const STATE_ZOOM_DELTA = 0.5;
const PAN_DURATION_MS = 500;
const HINT_SCRIM_ALPHA = 0.6;
/**
 * Android leaves a filled-in address scrolled to its end ("…Gujarat, 380120, India"); with the
 * cursor at the start while the box is not being edited, the reader sees where the place is.
 */
const START_OF_TEXT = { start: 0, end: 0 };

export interface PickedPoint {
  latitude: number;
  longitude: number;
}

interface AddressPickerProps {
  point: PickedPoint | null;
  address: string;
  onPointChange: (point: PickedPoint) => void;
  onAddressChange: (address: string) => void;
  /** Called when the geocoder itself fails, so the form can say so inline. */
  onSearchFailed?: () => void;
}

export default function AddressPicker({
  point,
  address,
  onPointChange,
  onAddressChange,
  onSearchFailed,
}: AddressPickerProps) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const mapRef = useRef<ComponentRef<typeof MapView> | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  const moveTo = (latitude: number, longitude: number) => {
    onPointChange({ latitude, longitude });
    // The web map has no animation; it re-centres on the marker instead.
    mapRef.current?.animateToRegion?.(
      { latitude, longitude, latitudeDelta: CLOSE_ZOOM_DELTA, longitudeDelta: CLOSE_ZOOM_DELTA },
      PAN_DURATION_MS,
    );
  };

  const describePoint = async (latitude: number, longitude: number) => {
    const placeAddress = await findAddressAt(latitude, longitude);
    if (placeAddress) onAddressChange(placeAddress);
  };

  const searchAddress = async () => {
    if (!address.trim()) {
      notify.info(t('citizen.addressPicker.searchEmpty'));
      return;
    }
    setIsSearching(true);
    try {
      const [match] = await locationsApi.geocode(address.trim());
      if (match) {
        moveTo(match.latitude, match.longitude);
        onAddressChange(match.display_name);
        haptics.success();
      } else {
        notify.info(t('citizen.addressPicker.noMatch'), 4000);
      }
    } catch (error) {
      notifyError(error, t('citizen.addressPicker.searchFailed'));
      onSearchFailed?.();
    } finally {
      setIsSearching(false);
    }
  };

  const useCurrentLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        notify.warn(t('citizen.addressPicker.permissionOff'), 6000);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      moveTo(position.coords.latitude, position.coords.longitude);
      haptics.success();
      await describePoint(position.coords.latitude, position.coords.longitude);
    } catch {
      notify.error(t('citizen.addressPicker.locateFailed'));
    } finally {
      setIsLocating(false);
    }
  };

  const placePin = (latitude: number, longitude: number) => {
    onPointChange({ latitude, longitude });
    describePoint(latitude, longitude);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.addressRow}>
        <TextInput
          style={[
            theme.type.body,
            theme.fonts.medium,
            styles.input,
            { color: colors.ink, backgroundColor: colors['surface-alt'], borderColor: colors.border, borderRadius: theme.radius.md },
          ]}
          placeholder={t('citizen.addressPicker.searchPlaceholder')}
          placeholderTextColor={colors['ink-subtle']}
          value={address}
          onChangeText={onAddressChange}
          onSubmitEditing={searchAddress}
          onFocus={() => setIsEditingAddress(true)}
          onBlur={() => setIsEditingAddress(false)}
          selection={Platform.OS === 'android' && !isEditingAddress ? START_OF_TEXT : undefined}
          returnKeyType="search"
          accessibilityLabel={t('citizen.addressPicker.addressLabel')}
        />
        {isSearching ? (
          <View style={[styles.searching, { borderRadius: theme.radius.md, backgroundColor: colors['primary-soft'] }]}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        ) : (
          <IconButton icon="search" accessibilityLabel={t('citizen.addressPicker.searchLabel')} onPress={searchAddress} size={54} />
        )}
      </View>

      <Button
        variant="secondary"
        icon="locate"
        onPress={useCurrentLocation}
        isLoading={isLocating}
        loadingText={t('citizen.addressPicker.locating')}
        isFullWidth
      >
        {t('citizen.addressPicker.useCurrentLocation')}
      </Button>

      <View style={[styles.mapContainer, { borderRadius: theme.radius.lg, backgroundColor: colors['neutral-soft'] }]}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={{
            latitude: point?.latitude ?? DEFAULT_CENTER.latitude,
            longitude: point?.longitude ?? DEFAULT_CENTER.longitude,
            latitudeDelta: point ? CLOSE_ZOOM_DELTA : STATE_ZOOM_DELTA,
            longitudeDelta: point ? CLOSE_ZOOM_DELTA : STATE_ZOOM_DELTA,
          }}
          onPress={(event: { nativeEvent: { coordinate: PickedPoint } }) =>
            placePin(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude)
          }
        >
          {point && (
            <Marker
              coordinate={point}
              draggable
              pinColor={colors.primary}
              onDragEnd={(event: { nativeEvent: { coordinate: PickedPoint } }) =>
                placePin(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude)
              }
            />
          )}
        </MapView>
        <View style={[styles.hint, { backgroundColor: withAlpha(colors.ink, HINT_SCRIM_ALPHA) }]}>
          <Icon name="pin" size={13} color={colors['on-primary']} />
          <Text style={[theme.type.caption, { color: colors['on-primary'] }]}>
            {point
              ? `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}  ·  ${t('citizen.addressPicker.adjustHint')}`
              : t('citizen.addressPicker.placeHint')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  addressRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 54, borderWidth: 1, paddingHorizontal: 16 },
  searching: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  mapContainer: { overflow: 'hidden', height: 220 },
  map: { flex: 1 },
  hint: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});

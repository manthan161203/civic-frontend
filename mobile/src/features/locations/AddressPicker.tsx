/**
 * Pick a point on the map: search an address, use the phone's location, or
 * tap and drag the pin. Every change reports the coordinates, and the address
 * the point resolves to when the geocoder knows one.
 *
 * The profile screen had two copies of this and setup a third.
 */

import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import * as Location from 'expo-location';

import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/PlatformMap';
import { haptics } from '../../lib/haptics';
import { notify, notifyError } from '../../lib/notify';
import { findAddressAt } from './geocoding.utils';
import { locationsApi } from './locations.api';

/** Gujarat, roughly centred, for a map with no point yet. */
const DEFAULT_CENTER = { latitude: 22.2587, longitude: 71.1924 };
const CLOSE_ZOOM_DELTA = 0.005;
const STATE_ZOOM_DELTA = 0.5;
const PAN_DURATION_MS = 500;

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
  const mapRef = useRef<ComponentRef<typeof MapView> | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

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
    if (!address.trim()) return;
    setIsSearching(true);
    try {
      const [match] = await locationsApi.geocode(address.trim());
      if (match) {
        moveTo(match.latitude, match.longitude);
        onAddressChange(match.display_name);
        haptics.success();
      } else {
        notify.info('No match for that address. Try adding a landmark or the area name.', 4000);
      }
    } catch (error) {
      notifyError(error, 'Address search failed. Try again, or drag the pin.');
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
        notify.warn('Location access is off. Enable it in Settings, or set your home on the map.', 6000);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      moveTo(position.coords.latitude, position.coords.longitude);
      haptics.success();
      await describePoint(position.coords.latitude, position.coords.longitude);
    } catch {
      notify.error('Could not get your location. Try the map instead.');
    } finally {
      setIsLocating(false);
    }
  };

  const placePin = (latitude: number, longitude: number) => {
    onPointChange({ latitude, longitude });
    describePoint(latitude, longitude);
  };

  return (
    <View>
      <View style={styles.addressRow}>
        <TextInput
          style={[styles.input, styles.addressInput]}
          placeholder="Search address…"
          placeholderTextColor="#9ca3af"
          value={address}
          onChangeText={onAddressChange}
          onSubmitEditing={searchAddress}
          returnKeyType="search"
          accessibilityLabel="Address"
        />
        <TouchableOpacity
          style={[styles.searchButton, isSearching && styles.busy]}
          onPress={searchAddress}
          disabled={isSearching}
          accessibilityRole="button"
          accessibilityLabel="Search address"
        >
          {isSearching ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="search" size={18} color="#fff" />}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.gpsButton, isLocating && styles.busy]}
        onPress={useCurrentLocation}
        disabled={isLocating}
        accessibilityRole="button"
      >
        {isLocating ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="locate" size={18} color="#fff" />}
        <Text style={styles.gpsButtonText}>{isLocating ? 'Getting location…' : 'Use My Current Location'}</Text>
      </TouchableOpacity>

      <View style={styles.mapContainer}>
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
              pinColor="#1a56db"
              onDragEnd={(event: { nativeEvent: { coordinate: PickedPoint } }) =>
                placePin(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude)
              }
            />
          )}
        </MapView>
        <View style={styles.hint}>
          <Ionicons name="location-sharp" size={13} color="#fff" />
          <Text style={styles.hintText}>
            {point
              ? `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}  ·  Drag pin or tap to adjust`
              : 'Tap map to pin your location'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  addressRow: { flexDirection: 'row', gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  addressInput: { flex: 1 },
  searchButton: {
    width: 44,
    height: 44,
    backgroundColor: '#1a56db',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  busy: { opacity: 0.6 },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  gpsButtonText: { fontSize: 14, color: '#fff', fontWeight: '600' },
  mapContainer: { borderRadius: 12, overflow: 'hidden', marginTop: 8, height: 220, backgroundColor: '#e5e7eb' },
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
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hintText: { fontSize: 12, color: '#fff' },
});

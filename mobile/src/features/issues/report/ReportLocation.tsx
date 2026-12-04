/**
 * The location part of the report form: the shared address picker, an
 * optional landmark, and the ward.
 */

import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import AddressPicker from '../../locations/AddressPicker';
import LocationCascadePicker from '../../locations/LocationCascadePicker';
import { reportStyles } from './issueReport.styles';
import type { useReportLocation } from './useReportLocation';

interface ReportLocationProps {
  location: ReturnType<typeof useReportLocation>;
  landmark: string;
  onLandmarkChange: (landmark: string) => void;
}

export default function ReportLocation({ location, landmark, onLandmarkChange }: ReportLocationProps) {
  return (
    <>
      <View style={reportStyles.section}>
        <Text style={reportStyles.sectionTitle}>Location *</Text>
        {location.isLocationDenied && (
          <Text style={styles.denied}>Location access is off. Search an address or tap the map to place the pin.</Text>
        )}
        {/* The map reads its starting point once, so it waits for the first GPS attempt. */}
        {location.isLocating ? (
          <View style={styles.locating}>
            <ActivityIndicator color="#1a56db" />
            <Text style={styles.locatingText}>Finding your location…</Text>
          </View>
        ) : (
          <AddressPicker
            point={location.point}
            address={location.address}
            onPointChange={location.movePoint}
            onAddressChange={location.setAddress}
          />
        )}
        <Text style={styles.fieldLabel}>Landmark or details (optional)</Text>
        <TextInput
          style={reportStyles.input}
          value={landmark}
          onChangeText={onLandmarkChange}
          placeholder="Near the school gate, opposite the temple…"
        />
      </View>

      <View style={reportStyles.section}>
        <Text style={reportStyles.sectionTitle}>Ward (optional)</Text>
        {location.isWardFromPoint && (
          <View style={styles.wardHint}>
            <Ionicons name="location" size={14} color="#059669" />
            <Text style={styles.wardHintText}>The ward nearest the pin</Text>
          </View>
        )}
        <LocationCascadePicker selection={location.selection} onChange={location.setSelection} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  denied: { fontSize: 13, color: '#dc2626', marginBottom: 10 },
  locating: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 24, justifyContent: 'center' },
  locatingText: { fontSize: 13, color: '#6b7280' },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 12,
    marginBottom: 4,
  },
  wardHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  wardHintText: { fontSize: 12, color: '#059669', fontWeight: '500' },
});

/**
 * The location part of the report form: the shared address picker, an
 * optional landmark, and the ward.
 */

import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import AddressPicker from '../../locations/AddressPicker';
import LocationCascadePicker from '../../locations/LocationCascadePicker';
import { useTheme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';
import type { useReportLocation } from './useReportLocation';

interface ReportLocationProps {
  location: ReturnType<typeof useReportLocation>;
  landmark: string;
  onLandmarkChange: (landmark: string) => void;
  /** Shown under the map until the pin is placed. */
  error?: string;
}

export default function ReportLocation({ location, landmark, onLandmarkChange, error }: ReportLocationProps) {
  const theme = useTheme();
  const reportStyles = useReportStyles();
  return (
    <>
      <View style={reportStyles.section}>
        <Text style={reportStyles.question}>Where is it?</Text>
        <Text style={reportStyles.hint}>Use your location, search an address, or tap the map to move the pin.</Text>
        {location.isLocationDenied && (
          <Text style={[theme.type.body, styles.notice, { color: theme.colors.warning }]}>
            Location access is off, so the pin is not on you. Search an address or tap the map.
          </Text>
        )}
        {/* The map reads its starting point once, so it waits for the first GPS attempt. */}
        {location.isLocating ? (
          <View style={styles.locating} accessibilityRole="progressbar" accessibilityLabel="Finding your location">
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>Finding your location…</Text>
          </View>
        ) : (
          <AddressPicker
            point={location.point}
            address={location.address}
            onPointChange={location.movePoint}
            onAddressChange={location.setAddress}
          />
        )}
        {error ? (
          <Text style={reportStyles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Text style={reportStyles.label}>Landmark or details (optional)</Text>
        <TextInput
          style={reportStyles.input}
          value={landmark}
          onChangeText={onLandmarkChange}
          placeholder="Near the school gate, opposite the temple…"
          placeholderTextColor={theme.colors['ink-subtle']}
          accessibilityLabel="Landmark or details"
        />
      </View>

      <View style={reportStyles.section}>
        <Text style={reportStyles.question}>Ward (optional)</Text>
        {location.isWardFromPoint && (
          <View style={[styles.wardHint, { backgroundColor: theme.colors['success-soft'], borderRadius: theme.radius.md }]}>
            <Ionicons name="location" size={14} color={theme.colors.success} />
            <Text style={[theme.type.caption, { color: theme.colors.success }]}>The ward nearest the pin</Text>
          </View>
        )}
        <LocationCascadePicker selection={location.selection} onChange={location.setSelection} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 10 },
  locating: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 24, justifyContent: 'center' },
  wardHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, paddingHorizontal: 10, paddingVertical: 6 },
});

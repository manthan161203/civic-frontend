/**
 * The location part of the report form: the shared address picker, an
 * optional landmark, and the ward.
 */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useT } from '@/i18n';

import Icon from '../../../components/ui/Icon';
import TextField from '../../../components/ui/TextField';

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
  const t = useT();
  const reportStyles = useReportStyles();
  return (
    <>
      <View style={reportStyles.section}>
        <Text style={reportStyles.question}>{t('issue.location.question')}</Text>
        <Text style={reportStyles.hint}>{t('issue.location.hint')}</Text>
        {location.isLocationDenied && (
          <View style={[styles.notice, { backgroundColor: theme.colors['warning-soft'], borderRadius: theme.radius.md }]}>
            <Icon name="alert-triangle" size={16} color={theme.colors['warning-strong']} />
            <Text style={[theme.type.caption, styles.flex, { color: theme.colors['warning-strong'] }]}>
              {t('issue.location.denied')}
            </Text>
          </View>
        )}
        {/* The map reads its starting point once, so it waits for the first GPS attempt. */}
        {location.isLocating ? (
          <View style={styles.locating} accessibilityRole="progressbar" accessibilityLabel={t('issue.location.finding')}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>{t('issue.location.findingProgress')}</Text>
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
        <View style={styles.landmark}>
          <TextField
            label={t('issue.location.landmarkLabel')}
            value={landmark}
            onChangeText={onLandmarkChange}
            placeholder={t('issue.location.landmarkPlaceholder')}
            accessibilityLabel={t('issue.location.landmarkA11y')}
          />
        </View>
      </View>

      <View style={reportStyles.section}>
        <Text style={reportStyles.question}>{t('issue.location.wardQuestion')}</Text>
        {location.isWardFromPoint && (
          <View style={[styles.wardHint, { backgroundColor: theme.colors['success-soft'], borderRadius: theme.radius.md }]}>
            <Icon name="pin" size={14} color={theme.colors['success-strong']} />
            <Text style={[theme.type.caption, theme.fonts.semibold, { color: theme.colors['success-strong'] }]}>
              {t('issue.location.wardFromPin')}
            </Text>
          </View>
        )}
        <LocationCascadePicker selection={location.selection} onChange={location.setSelection} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, marginBottom: 10 },
  flex: { flex: 1 },
  landmark: { marginTop: 14 },
  locating: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 24, justifyContent: 'center' },
  wardHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, paddingHorizontal: 10, paddingVertical: 6 },
});

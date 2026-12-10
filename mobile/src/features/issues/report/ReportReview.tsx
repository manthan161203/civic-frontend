/**
 * Check your answers before sending (GOV.UK pattern): each answer on a row with a
 * "Change" link back to its step.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppImage from '../../../components/AppImage';
import { useTheme } from '../../../theme';
import type { ReportPhoto } from './PhotoPicker';

export interface ReviewRow {
  label: string;
  value: string;
  /** The step "Change" goes back to. */
  stepIndex: number;
}

interface ReportReviewProps {
  rows: ReviewRow[];
  photos: ReportPhoto[];
  photoStepIndex: number;
  onChange: (stepIndex: number) => void;
}

export default function ReportReview({ rows, photos, photoStepIndex, onChange }: ReportReviewProps) {
  const theme = useTheme();
  const rowStyle = [styles.row, { borderBottomColor: theme.colors.divider }];

  const changeLink = (stepIndex: number, label: string) => (
    <Pressable
      onPress={() => onChange(stepIndex)}
      hitSlop={12}
      style={styles.change}
      accessibilityRole="link"
      accessibilityLabel={`Change ${label.toLowerCase()}`}
    >
      <Text style={[theme.type.label, { color: theme.colors.primary }]}>Change</Text>
    </Pressable>
  );

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
      ]}
    >
      <Text style={[theme.type.heading, styles.title, { color: theme.colors.ink }]} accessibilityRole="header">
        Check your report before sending
      </Text>
      {rows.map((row) => (
        <View key={row.label} style={rowStyle}>
          <View style={styles.text}>
            <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{row.label}</Text>
            <Text style={[theme.type.body, { color: theme.colors.ink }]}>{row.value}</Text>
          </View>
          {changeLink(row.stepIndex, row.label)}
        </View>
      ))}
      <View style={[rowStyle, styles.lastRow]}>
        <View style={styles.text}>
          <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>Photos</Text>
          {photos.length === 0 ? (
            <Text style={[theme.type.body, { color: theme.colors.ink }]}>None</Text>
          ) : (
            <View style={styles.thumbs}>
              {photos.map((photo, index) => (
                <AppImage
                  key={photo.uri}
                  source={{ uri: photo.uri }}
                  style={[styles.thumb, { borderRadius: theme.radius.sm }]}
                  accessibilityLabel={`Photo ${index + 1}`}
                />
              ))}
            </View>
          )}
        </View>
        {changeLink(photoStepIndex, 'Photos')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  title: { marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lastRow: { borderBottomWidth: 0 },
  text: { flex: 1, gap: 2 },
  change: { minHeight: 24, justifyContent: 'center' },
  thumbs: { flexDirection: 'row', gap: 8, marginTop: 4 },
  thumb: { width: 56, height: 56 },
});

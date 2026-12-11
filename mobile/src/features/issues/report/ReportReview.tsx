/**
 * Check your answers before sending (GOV.UK pattern): each answer on a row with a
 * "Change" link back to its step.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useT } from '@/i18n';

import AppImage from '../../../components/AppImage';
import Card from '../../../components/ui/Card';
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
  const t = useT();
  const rowStyle = [styles.row, { borderBottomColor: theme.colors.divider }];

  const changeLink = (stepIndex: number, label: string) => (
    <Pressable
      onPress={() => onChange(stepIndex)}
      style={styles.change}
      accessibilityRole="link"
      accessibilityLabel={t('issue.report.changeA11y', { answer: label })}
    >
      <Text style={[theme.type.label, theme.fonts.bold, { color: theme.colors.primary }]}>{t('issue.report.change')}</Text>
    </Pressable>
  );

  return (
    <Card>
      <Text style={[theme.type.heading, theme.fonts.bold, styles.title, { color: theme.colors.ink }]} accessibilityRole="header">
        {t('issue.report.reviewTitle')}
      </Text>
      {rows.map((row) => (
        <View key={row.label} style={rowStyle}>
          <View style={styles.text}>
            <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{row.label}</Text>
            <Text style={[theme.type.body, theme.fonts.medium, { color: theme.colors.ink }]}>{row.value}</Text>
          </View>
          {changeLink(row.stepIndex, row.label)}
        </View>
      ))}
      <View style={[rowStyle, styles.lastRow]}>
        <View style={styles.text}>
          <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{t('issue.report.reviewPhotos')}</Text>
          {photos.length === 0 ? (
            <Text style={[theme.type.body, { color: theme.colors.ink }]}>{t('issue.report.reviewNoPhotos')}</Text>
          ) : (
            <View style={styles.thumbs}>
              {photos.map((photo, index) => (
                <AppImage
                  key={photo.uri}
                  source={{ uri: photo.uri }}
                  style={[styles.thumb, { borderRadius: theme.radius.xs + 4 }]}
                  accessibilityLabel={t('issue.report.photoNumber', { number: index + 1 })}
                />
              ))}
            </View>
          )}
        </View>
        {changeLink(photoStepIndex, t('issue.report.reviewPhotos'))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lastRow: { borderBottomWidth: 0 },
  text: { flex: 1, gap: 2 },
  change: { minHeight: 48, minWidth: 48, alignItems: 'flex-end', justifyContent: 'center' },
  thumbs: { flexDirection: 'row', gap: 8, marginTop: 4 },
  thumb: { width: 56, height: 56 },
});

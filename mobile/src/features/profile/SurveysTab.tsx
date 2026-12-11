/** The satisfaction surveys the citizen answered after a resolution. */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Pill from '../../components/ui/Pill';
import { useLocaleTag, useT } from '@/i18n';
import { useTheme } from '../../theme';
import { formatDate, type Tone } from './profileTab.utils';

export interface Survey {
  id: string;
  speed_rating: 1 | 2 | 3;
  fully_resolved: boolean;
  would_report_again: boolean;
  feedback?: string | null;
  created_at?: string | null;
}

const SPEED_LABEL_KEYS: Record<number, string> = {
  1: 'citizen.surveys.speedSlow',
  2: 'citizen.surveys.speedAverage',
  3: 'citizen.surveys.speedFast',
};
const SPEED_TONES: Record<number, Tone> = { 1: 'danger', 2: 'warning', 3: 'success' };

function YesNoRow({ label, value }: { label: string; value: boolean }) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  return (
    <View style={styles.row}>
      <Text style={[theme.type.label, theme.fonts.regular, { color: colors['ink-muted'] }]}>{label}</Text>
      <Text style={[theme.type.label, theme.fonts.bold, { color: value ? colors.success : colors.danger }]}>
        {value ? t('common.words.yes') : t('common.words.no')}
      </Text>
    </View>
  );
}

export default function SurveysTab({ surveys, isLoading }: { surveys: Survey[]; isLoading: boolean }) {
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const { colors } = theme;
  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.spinner} />;
  if (surveys.length === 0) {
    return <EmptyState icon="star" title={t('citizen.surveys.emptyTitle')} isCompact />;
  }
  return (
    <View style={styles.list}>
      {surveys.map((survey) => (
        <Card key={survey.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[theme.type.label, theme.fonts.regular, { color: colors['ink-muted'] }]}>{t('citizen.surveys.speed')}</Text>
            <Pill
              label={SPEED_LABEL_KEYS[survey.speed_rating] ? t(SPEED_LABEL_KEYS[survey.speed_rating]) : ''}
              tone={SPEED_TONES[survey.speed_rating] ?? 'neutral'}
            />
          </View>
          <YesNoRow label={t('citizen.surveys.fullyResolved')} value={survey.fully_resolved} />
          <YesNoRow label={t('citizen.surveys.wouldReportAgain')} value={survey.would_report_again} />
          {survey.feedback ? (
            <Text style={[theme.type.label, theme.fonts.regular, styles.feedback, { color: colors.ink }]}>
              &ldquo;{survey.feedback}&rdquo;
            </Text>
          ) : null}
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{formatDate(survey.created_at, localeTag)}</Text>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: 24 },
  list: { gap: 10 },
  card: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feedback: { fontStyle: 'italic' },
});

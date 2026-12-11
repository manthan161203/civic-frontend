/** What the reporter answered in the satisfaction survey. */

import { StyleSheet, Text } from 'react-native';
import type { SurveyResponse } from '@civic/api-types';

import { useT } from '@/i18n';

import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';
import { SPEED_LABEL_KEYS } from './SurveyModal';

export default function SurveySummary({ survey }: { survey: SurveyResponse }) {
  const theme = useTheme();
  const t = useT();
  const speedKey = SPEED_LABEL_KEYS[survey.speed_rating - 1];
  const yes = t('common.words.yes');
  const no = t('common.words.no');
  return (
    <DetailSection title={t('issue.survey.summaryTitle')}>
      <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
        {t('issue.survey.summary', {
          fixed: survey.fully_resolved ? yes : no,
          speed: speedKey ? t(speedKey) : '—',
          again: survey.would_report_again ? yes : no,
        })}
      </Text>
      {survey.feedback ? (
        <Text style={[theme.type.body, styles.feedback, { color: theme.colors.ink }]}>{survey.feedback}</Text>
      ) : null}
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  feedback: { marginTop: 6 },
});

/** What the reporter answered in the satisfaction survey. */

import { StyleSheet, Text } from 'react-native';
import type { SurveyResponse } from '@civic/api-types';

import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';
import { SPEED_LABELS } from './SurveyModal';

export default function SurveySummary({ survey }: { survey: SurveyResponse }) {
  const theme = useTheme();
  const speed = SPEED_LABELS[survey.speed_rating - 1] ?? '—';
  return (
    <DetailSection title="Your survey answers">
      <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
        Fixed: {survey.fully_resolved ? 'Yes' : 'No'} · Speed: {speed} · Would report again:{' '}
        {survey.would_report_again ? 'Yes' : 'No'}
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

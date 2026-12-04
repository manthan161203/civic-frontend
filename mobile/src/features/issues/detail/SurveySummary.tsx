/** What the reporter answered in the satisfaction survey. */

import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { SurveyResponse } from '@civic/api-types';

import { detailStyles } from './issueDetail.styles';
import { SPEED_LABELS } from './SurveyModal';

export default function SurveySummary({ survey }: { survey: SurveyResponse }) {
  const speed = SPEED_LABELS[survey.speed_rating - 1] ?? '—';
  return (
    <View style={detailStyles.section}>
      <View style={styles.titleRow}>
        <Ionicons name="checkmark-circle" size={20} color="#059669" />
        <Text style={[detailStyles.sectionTitle, styles.title]}>Survey Submitted</Text>
      </View>
      <Text style={styles.answers}>
        Resolved: {survey.fully_resolved ? 'Yes' : 'No'} · Speed: {speed} · Would report again:{' '}
        {survey.would_report_again ? 'Yes' : 'No'}
      </Text>
      {survey.feedback ? <Text style={styles.feedback}>{survey.feedback}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { marginBottom: 0 },
  answers: { fontSize: 13, color: '#6b7280' },
  feedback: { fontSize: 13, color: '#374151', marginTop: 4 },
});

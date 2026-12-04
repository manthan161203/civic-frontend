/** The satisfaction surveys the citizen answered after a resolution. */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { cardStyles } from './ComplaintsTab';

export interface Survey {
  id: string;
  speed_rating: 1 | 2 | 3;
  fully_resolved: boolean;
  would_report_again: boolean;
  feedback?: string | null;
  created_at?: string | null;
}

const SPEED_LABELS: Record<number, string> = { 1: 'Slow', 2: 'Average', 3: 'Fast' };
const SPEED_COLORS: Record<number, string> = { 1: '#ef4444', 2: '#f59e0b', 3: '#22c55e' };
const YES_COLOR = '#22c55e';
const NO_COLOR = '#ef4444';

function YesNoRow({ label, value }: { label: string; value: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: value ? YES_COLOR : NO_COLOR }]}>{value ? 'Yes' : 'No'}</Text>
    </View>
  );
}

export default function SurveysTab({ surveys, isLoading }: { surveys: Survey[]; isLoading: boolean }) {
  if (isLoading) return <ActivityIndicator color="#1a56db" style={cardStyles.spinner} />;
  if (surveys.length === 0) {
    return (
      <View style={cardStyles.empty}>
        <Ionicons name="star-outline" size={40} color="#d1d5db" />
        <Text style={cardStyles.emptyText}>No surveys submitted yet</Text>
      </View>
    );
  }
  return (
    <View>
      {surveys.map((survey) => (
        <View key={survey.id} style={cardStyles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Speed</Text>
            <View style={[styles.speedBadge, { backgroundColor: SPEED_COLORS[survey.speed_rating] }]}>
              <Text style={styles.speedText}>{SPEED_LABELS[survey.speed_rating]}</Text>
            </View>
          </View>
          <YesNoRow label="Fully Resolved" value={survey.fully_resolved} />
          <YesNoRow label="Would Report Again" value={survey.would_report_again} />
          {survey.feedback ? <Text style={styles.feedback}>&ldquo;{survey.feedback}&rdquo;</Text> : null}
          <Text style={cardStyles.date}>
            {survey.created_at ? new Date(survey.created_at).toLocaleDateString() : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  label: { fontSize: 13, color: '#6b7280' },
  value: { fontSize: 13, fontWeight: '700' },
  speedBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  speedText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  feedback: { fontSize: 13, color: '#374151', fontStyle: 'italic', marginTop: 6, marginBottom: 6, lineHeight: 20 },
});

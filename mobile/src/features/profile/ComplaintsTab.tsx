/** The complaints the citizen filed about workers, with any admin reply. */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Pill from '../../components/ui/Pill';
import { useTheme } from '../../theme';
import { formatDate, type Tone } from './profileTab.utils';

export interface Complaint {
  id: string;
  reason: string;
  status: string;
  description?: string | null;
  admin_notes?: string | null;
  created_at?: string | null;
}

const REASON_LABELS: Record<string, string> = {
  rude_behavior: 'Rude Behavior',
  poor_work: 'Poor Work',
  delayed: 'Delayed',
  no_show: 'No Show',
  other: 'Other',
};
const REASON_TONES: Record<string, Tone> = {
  rude_behavior: 'danger',
  poor_work: 'warning',
  delayed: 'info',
  no_show: 'accent',
  other: 'neutral',
};
const STATUS_TONES: Record<string, Tone> = {
  pending: 'warning',
  investigating: 'info',
  resolved: 'success',
  dismissed: 'neutral',
};

export default function ComplaintsTab({ complaints, isLoading }: { complaints: Complaint[]; isLoading: boolean }) {
  const theme = useTheme();
  const { colors } = theme;
  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.spinner} />;
  if (complaints.length === 0) {
    return <EmptyState icon="shield-check" title="No complaints filed yet" isCompact />;
  }
  return (
    <View style={styles.list}>
      {complaints.map((complaint) => (
        <Card key={complaint.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Pill label={REASON_LABELS[complaint.reason] ?? complaint.reason} tone={REASON_TONES[complaint.reason] ?? 'neutral'} />
            <Pill
              label={complaint.status.charAt(0).toUpperCase() + complaint.status.slice(1)}
              tone={STATUS_TONES[complaint.status] ?? 'neutral'}
              accessibilityLabel={`Status: ${complaint.status}`}
            />
          </View>
          {complaint.description ? (
            <Text style={[theme.type.label, theme.fonts.regular, { color: colors['ink-muted'] }]} numberOfLines={3}>
              {complaint.description}
            </Text>
          ) : null}
          {complaint.admin_notes ? (
            <View style={[styles.adminNote, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.sm }]}>
              <Text style={[theme.type.caption, theme.fonts.bold, { color: colors['primary-strong'] }]}>Admin note</Text>
              <Text style={[theme.type.caption, { color: colors['primary-strong'] }]}>{complaint.admin_notes}</Text>
            </View>
          ) : null}
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{formatDate(complaint.created_at)}</Text>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: 24 },
  list: { gap: 10 },
  card: { gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  adminNote: { padding: 10, gap: 2 },
});

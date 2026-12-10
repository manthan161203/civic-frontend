/** The complaints the citizen filed about workers, with any admin reply. */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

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
const REASON_COLORS: Record<string, string> = {
  rude_behavior: '#fee2e2',
  poor_work: '#fef3c7',
  delayed: '#dbeafe',
  no_show: '#f3e8ff',
  other: '#f3f4f6',
};
const STATUS_BACKGROUNDS: Record<string, string> = {
  pending: '#fef9c3',
  investigating: '#dbeafe',
  resolved: '#dcfce7',
  dismissed: '#f3f4f6',
};
const STATUS_COLORS: Record<string, string> = {
  pending: '#854d0e',
  investigating: '#1d4ed8',
  resolved: '#15803d',
  dismissed: '#6b7280',
};

export default function ComplaintsTab({ complaints, isLoading }: { complaints: Complaint[]; isLoading: boolean }) {
  if (isLoading) return <ActivityIndicator color="#1a56db" style={styles.spinner} />;
  if (complaints.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="shield-checkmark-outline" size={40} color="#d1d5db" />
        <Text style={styles.emptyText}>No complaints filed yet</Text>
      </View>
    );
  }
  return (
    <View>
      {complaints.map((complaint) => (
        <View key={complaint.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: REASON_COLORS[complaint.reason] ?? '#f3f4f6' }]}>
              <Text style={styles.reasonText}>{REASON_LABELS[complaint.reason] ?? complaint.reason}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: STATUS_BACKGROUNDS[complaint.status] ?? '#f3f4f6' }]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[complaint.status] ?? '#6b7280' }]}>
                {complaint.status}
              </Text>
            </View>
          </View>
          <Text style={styles.description} numberOfLines={3}>
            {complaint.description}
          </Text>
          {complaint.admin_notes ? (
            <View style={styles.adminNote}>
              <Text style={styles.adminNoteLabel}>Admin note:</Text>
              <Text style={styles.adminNoteText}>{complaint.admin_notes}</Text>
            </View>
          ) : null}
          <Text style={styles.date}>
            {complaint.created_at ? new Date(complaint.created_at).toLocaleDateString() : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  date: { fontSize: 11, color: '#9ca3af' },
  spinner: { marginTop: 24 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
});

const styles = StyleSheet.create({
  ...cardStyles,
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  reasonText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  statusText: { fontSize: 12, fontWeight: '700' },
  description: { fontSize: 13, color: '#4b5563', lineHeight: 20, marginBottom: 8 },
  adminNote: { backgroundColor: '#eff6ff', borderRadius: 8, padding: 10, marginBottom: 8 },
  adminNoteLabel: { fontSize: 11, fontWeight: '700', color: '#1d4ed8', marginBottom: 2 },
  adminNoteText: { fontSize: 12, color: '#1e40af' },
});

/**
 * Similar open issues within 300 m of the new report. Opening one follows it
 * (an upvote) instead of filing a duplicate; "Report Anyway" files it.
 */

import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

const SHOWN_DUPLICATES = 5;

const STATUS_BACKGROUNDS: Record<string, string> = {
  open: '#fee2e2',
  assigned: '#ede9fe',
  in_progress: '#fef3c7',
};

interface DuplicateSheetProps {
  duplicates: IssueResponse[];
  typeLabel: string;
  onOpen: (issue: IssueResponse) => void;
  onReportAnyway: () => void;
  onCancel: () => void;
}

export default function DuplicateSheet({ duplicates, typeLabel, onOpen, onReportAnyway, onCancel }: DuplicateSheetProps) {
  const count = duplicates.length;
  return (
    <Modal visible={count > 0} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Ionicons name="warning-outline" size={24} color="#f59e0b" />
            <Text style={styles.title}>Similar Issues Found</Text>
          </View>
          <Text style={styles.subtitle}>
            {count} similar {typeLabel.toLowerCase()} issue{count > 1 ? 's are' : ' is'} already reported within 300 m.
          </Text>
          <ScrollView style={styles.list} nestedScrollEnabled>
            {duplicates.slice(0, SHOWN_DUPLICATES).map((issue) => (
              <TouchableOpacity key={issue.id} style={styles.item} onPress={() => onOpen(issue)} accessibilityRole="button">
                <View style={styles.itemRow}>
                  <Text style={styles.itemType}>{issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type)}</Text>
                  <View style={[styles.status, { backgroundColor: STATUS_BACKGROUNDS[issue.status] || '#e5e7eb' }]}>
                    <Text style={styles.statusText}>{getIssueStatusLabel(issue.status)}</Text>
                  </View>
                </View>
                <Text style={styles.itemDescription} numberOfLines={2}>
                  {issue.description}
                </Text>
                <Text style={styles.itemLink}>Tap to view →</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={styles.buttons}>
            <TouchableOpacity style={styles.secondary} onPress={onCancel} accessibilityRole="button">
              <Text style={styles.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primary} onPress={onReportAnyway} accessibilityRole="button">
              <Text style={styles.primaryText}>Report Anyway</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '75%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6b7280', marginBottom: 12 },
  list: { maxHeight: 260 },
  item: { backgroundColor: '#f9fafb', borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  itemType: { fontSize: 13, fontWeight: '700', color: '#374151', textTransform: 'capitalize' },
  status: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 11, fontWeight: '600', color: '#374151', textTransform: 'capitalize' },
  itemDescription: { fontSize: 13, color: '#4b5563', lineHeight: 18 },
  itemLink: { fontSize: 12, color: '#1a56db', marginTop: 4, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  secondary: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  secondaryText: { color: '#374151', fontWeight: '600', fontSize: 14 },
  primary: { flex: 1, height: 48, borderRadius: 10, backgroundColor: '#1a56db', justifyContent: 'center', alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

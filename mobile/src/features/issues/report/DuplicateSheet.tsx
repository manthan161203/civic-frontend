/**
 * Similar open issues within 300 m of the new report. Following one (an upvote) adds weight
 * to it instead of filing a duplicate; "Report it anyway" files the new one.
 */

import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { StatusPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';

const SHOWN_DUPLICATES = 5;

interface DuplicateSheetProps {
  duplicates: IssueResponse[];
  typeLabel: string;
  onOpen: (issue: IssueResponse) => void;
  onReportAnyway: () => void;
  onCancel: () => void;
}

export default function DuplicateSheet({ duplicates, typeLabel, onOpen, onReportAnyway, onCancel }: DuplicateSheetProps) {
  const theme = useTheme();
  const count = duplicates.length;
  return (
    <Modal visible={count > 0} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel" />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors['surface-raised'],
              borderTopLeftRadius: theme.radius.xl,
              borderTopRightRadius: theme.radius.xl,
            },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Ionicons name="people-outline" size={24} color={theme.colors.warning} />
            <Text style={[theme.type.title, { color: theme.colors.ink }]} accessibilityRole="header">
              Someone may have reported this
            </Text>
          </View>
          <Text style={[theme.type.body, styles.subtitle, { color: theme.colors['ink-muted'] }]}>
            {count} {typeLabel.toLowerCase()} report{count > 1 ? 's are' : ' is'} already open within 300 m. Following
            one adds your voice to it, and the crew is not sent twice.
          </Text>
          <ScrollView style={styles.list} nestedScrollEnabled>
            {duplicates.slice(0, SHOWN_DUPLICATES).map((issue) => (
              <Pressable
                key={issue.id}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: theme.colors['surface-alt'],
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                  pressed && styles.pressed,
                ]}
                onPress={() => onOpen(issue)}
                accessibilityRole="button"
                accessibilityHint="Follows this report and opens it"
              >
                <View style={styles.itemRow}>
                  <Text style={[theme.type.label, styles.flex, { color: theme.colors.ink }]}>
                    {issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type)}
                  </Text>
                  <StatusPill status={issue.status} />
                </View>
                <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]} numberOfLines={2}>
                  {issue.description}
                </Text>
                <Text style={[theme.type.caption, styles.link, { color: theme.colors.primary }]}>Follow this one</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              { borderColor: theme.colors['border-strong'], borderRadius: theme.radius.lg },
              pressed && styles.pressed,
            ]}
            onPress={onReportAnyway}
            accessibilityRole="button"
          >
            <Text style={[theme.type.label, { color: theme.colors.ink }]}>It is a different problem: report it</Text>
          </Pressable>
          <Pressable style={styles.cancel} onPress={onCancel} accessibilityRole="button">
            <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { padding: 20, paddingBottom: 28, maxHeight: '80%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  subtitle: { marginBottom: 12 },
  list: { flexGrow: 0 },
  item: { padding: 12, marginBottom: 8, borderWidth: StyleSheet.hairlineWidth, gap: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  link: { fontWeight: '700' },
  pressed: { opacity: 0.75 },
  button: { minHeight: 48, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});

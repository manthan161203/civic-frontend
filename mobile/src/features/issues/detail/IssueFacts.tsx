/**
 * Three small facts under the title: the ward (or the type, when no ward is recorded), when it
 * was reported, and how many people it affects. Only fields the issue carries; nothing is
 * estimated.
 */

import { StyleSheet, Text, View } from 'react-native';
import { formatDate, getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { useTheme } from '../../../theme';

interface Fact {
  label: string;
  value: string;
}

export default function IssueFacts({ issue }: { issue: IssueResponse }) {
  const theme = useTheme();
  const { colors } = theme;
  const facts: Fact[] = [
    issue.ward
      ? { label: 'Ward', value: issue.ward }
      : { label: 'Type', value: issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type) },
    { label: 'Reported', value: formatDate(issue.created_at, 'en-IN') },
    { label: 'Upvotes', value: String(issue.upvote_count || 0) },
  ];
  return (
    <View style={styles.row}>
      {facts.map((fact) => (
        <View
          key={fact.label}
          style={[styles.fact, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.md }]}
          accessible
          accessibilityLabel={`${fact.label}: ${fact.value}`}
        >
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{fact.label}</Text>
          <Text style={[theme.type.label, theme.fonts.bold, styles.value, { color: colors.ink }]} numberOfLines={1}>
            {fact.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 16 },
  fact: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, borderWidth: StyleSheet.hairlineWidth, minWidth: 0 },
  value: { fontVariant: ['tabular-nums'] },
});

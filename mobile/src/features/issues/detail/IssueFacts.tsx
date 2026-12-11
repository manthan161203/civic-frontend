/**
 * Three small facts under the title: the ward (or the type, when no ward is recorded), when it
 * was reported, and how many people it affects. Only fields the issue carries; nothing is
 * estimated.
 *
 * Three tiles share a phone's width, so the date is short ("11 Dec", with the year only when it
 * is not this year) and a value may wrap to a second line instead of being cut off.
 */

import { StyleSheet, Text, View } from 'react-native';
import { formatDate, getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { useTheme } from '../../../theme';
import { useLanguage, useLocaleTag, useT } from '@/i18n';

const VALUE_LINES = 2;

/** `11 Dec` this year, `11 Dec 2025` before it. */
export function formatShortDate(value: string | null | undefined, localeTag: string, now: Date = new Date()): string {
  const date = value ? new Date(value) : null;
  const isThisYear = !!date && date.getFullYear() === now.getFullYear();
  return formatDate(value, localeTag, { day: 'numeric', ...(isThisYear ? { year: undefined } : {}) });
}

interface Fact {
  id: string;
  label: string;
  value: string;
}

export default function IssueFacts({ issue }: { issue: IssueResponse }) {
  const language = useLanguage();
  const localeTag = useLocaleTag();
  const t = useT();
  const theme = useTheme();
  const { colors } = theme;
  const facts: Fact[] = [
    issue.ward
      ? { id: 'ward', label: t('issue.facts.ward'), value: issue.ward }
      : {
          id: 'type',
          label: t('issue.facts.type'),
          value: issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language),
        },
    { id: 'reported', label: t('issue.facts.reported'), value: formatShortDate(issue.created_at, localeTag) },
    { id: 'upvotes', label: t('issue.facts.upvotes'), value: String(issue.upvote_count || 0) },
  ];
  return (
    <View style={styles.row}>
      {facts.map((fact) => (
        <View
          key={fact.id}
          style={[styles.fact, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.md }]}
          accessible
          accessibilityLabel={t('issue.facts.a11y', { label: fact.label, value: fact.value })}
        >
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{fact.label}</Text>
          <Text style={[theme.type.label, theme.fonts.bold, styles.value, { color: colors.ink }]} numberOfLines={VALUE_LINES}>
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

/**
 * A short label on a soft background in one tone: an issue's status, priority, or type.
 * The label is always text, so the colour never carries the meaning alone.
 */

import { StyleSheet, Text, View } from 'react-native';
import { ISSUE_STATUS_TONES, type Tone } from '@civic/ui-tokens';
import { getIssuePriorityLabel, getIssueStatusLabel } from '@civic/domain';

import { useTheme } from '../../theme';

const PRIORITY_TONES: Readonly<Record<string, Tone>> = {
  urgent: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'neutral',
};

interface PillProps {
  label: string;
  tone?: Tone;
  accessibilityLabel?: string;
}

export default function Pill({ label, tone = 'neutral', accessibilityLabel }: PillProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.pill, { backgroundColor: theme.colors[`${tone}-soft`], borderRadius: theme.radius.full }]}
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Text style={[theme.type.caption, styles.text, { color: theme.colors[`${tone}-strong`] }]}>{label}</Text>
    </View>
  );
}

export function StatusPill({ status }: { status: string }) {
  const label = getIssueStatusLabel(status);
  return <Pill label={label} tone={ISSUE_STATUS_TONES[status] ?? 'neutral'} accessibilityLabel={`Status: ${label}`} />;
}

export function PriorityPill({ priority }: { priority: string }) {
  const label = getIssuePriorityLabel(priority);
  return (
    <Pill label={label} tone={PRIORITY_TONES[priority] ?? 'neutral'} accessibilityLabel={`Priority: ${label}`} />
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  text: { fontWeight: '700' },
});

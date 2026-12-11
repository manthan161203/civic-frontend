/**
 * A short label on a soft background in one tone: an issue's status, priority, or type, and the
 * "Worker" badge. The label is always text, so the colour never carries the meaning alone.
 * Status tones come from ISSUE_STATUS_TONES, the one mapping both apps share.
 */

import { StyleSheet, Text, View } from 'react-native';
import { ISSUE_STATUS_TONES, type Tone } from '@civic/ui-tokens';
import { getIssuePriorityLabel, getIssueStatusLabel } from '@civic/domain';

import { useTheme, withAlpha } from '../../theme';
import { useLanguage, useT } from '@/i18n';

/** The backend's priorities as tones, for the pill and for any dot or ring drawn beside it. */
export const PRIORITY_TONES: Readonly<Record<string, Tone>> = {
  urgent: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'neutral',
};

interface PillProps {
  label: string;
  tone?: Tone | 'saffron';
  accessibilityLabel?: string;
  /** A solid dark pill for use on a photo ("▲ 18", "1 / 3 photos"). */
  isOnPhoto?: boolean;
}

export default function Pill({ label, tone = 'neutral', accessibilityLabel, isOnPhoto = false }: PillProps) {
  const theme = useTheme();
  const background = isOnPhoto ? withAlpha(theme.colors.ink, PHOTO_SCRIM_ALPHA) : theme.colors[`${tone}-soft`];
  const ink = isOnPhoto ? theme.colors['on-primary'] : theme.colors[`${tone}-strong`];
  return (
    <View
      style={[styles.pill, { backgroundColor: background, borderRadius: theme.radius.full }]}
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Text style={[theme.type.caption, theme.fonts.bold, { color: ink }]}>{label}</Text>
    </View>
  );
}

const PHOTO_SCRIM_ALPHA = 0.6;

export function StatusPill({ status }: { status: string }) {
  const language = useLanguage();
  const t = useT();
  const label = getIssueStatusLabel(status, language);
  return (
    <Pill
      label={label}
      tone={ISSUE_STATUS_TONES[status] ?? 'neutral'}
      accessibilityLabel={t('components.pill.status', { label })}
    />
  );
}

export function getPriorityTone(priority: string | null | undefined): Tone {
  return (priority && PRIORITY_TONES[priority]) || 'neutral';
}

export function PriorityPill({ priority }: { priority: string }) {
  const language = useLanguage();
  const t = useT();
  const label = getIssuePriorityLabel(priority, language);
  return (
    <Pill label={label} tone={getPriorityTone(priority)} accessibilityLabel={t('components.pill.priority', { label })} />
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
});

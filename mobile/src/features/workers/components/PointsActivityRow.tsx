/**
 * One line of a worker's points history: what earned (or cost) the points, when, and how many.
 * The backend's note is used when it reads as a sentence; a raw key falls back to a label.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { RewardTransactionResponse } from '@civic/api-types';

import type { IconName } from '../../../components/ui/Icon';
import IconTile, { type TileTone } from '../../../components/ui/IconTile';
import { useTheme } from '../../../theme';

const EVENT_META: Readonly<Record<string, { icon: IconName; tone: TileTone; label: string }>> = {
  task_resolved: { icon: 'check-circle', tone: 'success', label: 'Task resolved' },
  task_rated: { icon: 'star', tone: 'saffron', label: 'Received rating' },
  badge_earned: { icon: 'award', tone: 'accent', label: 'Badge earned' },
  login_streak: { icon: 'flame', tone: 'danger', label: 'Login streak' },
  task_accepted: { icon: 'hand', tone: 'primary', label: 'Task accepted' },
};

const DAY_MS = 86400000;
const WEEK_DAYS = 7;

function formatEarnedAt(dateString: string | null | undefined): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const days = Math.floor((Date.now() - date.getTime()) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < WEEK_DAYS) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

interface PointsActivityRowProps {
  transaction: RewardTransactionResponse;
  hasDivider?: boolean;
}

export default function PointsActivityRow({ transaction, hasDivider = false }: PointsActivityRowProps) {
  const theme = useTheme();
  const { colors } = theme;
  const meta = EVENT_META[transaction.event_type] ?? {
    icon: 'circle-dot' as IconName,
    tone: 'neutral' as TileTone,
    label: transaction.event_type?.replace(/_/g, ' '),
  };
  const isGain = transaction.points >= 0;
  const note = transaction.note;
  const looksRaw = !note || /^[+-]?\d+ for /.test(note) || note.includes('_');
  const label = looksRaw ? meta.label : note;
  const when = formatEarnedAt(transaction.earned_at);
  const points = `${isGain ? '+' : ''}${transaction.points} pts`;

  return (
    <View
      style={[styles.row, hasDivider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}
      accessible
      accessibilityLabel={`${label}, ${when}, ${points}`}
    >
      <IconTile icon={meta.icon} tone={meta.tone} size={38} />
      <View style={styles.info}>
        <Text style={[theme.type.label, { color: colors.ink }]} numberOfLines={2}>
          {label}
        </Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{when}</Text>
      </View>
      <Text style={[theme.type.label, theme.fonts.extrabold, { color: isGain ? colors.success : colors.danger }]}>
        {points}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14 },
  info: { flex: 1, gap: 1 },
});

/**
 * One line of a worker's points history: what earned (or cost) the points, when, and how many.
 * The backend's note is used when it reads as a sentence; a raw key falls back to a label.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { RewardTransactionResponse } from '@civic/api-types';

import IconTile from '../../../components/ui/IconTile';
import { useLocaleTag, useT, type Translate } from '../../../i18n';
import { useTheme } from '../../../theme';
import { getRewardEventMeta } from '../../rewards/rewardEvents';

const DAY_MS = 86400000;
const WEEK_DAYS = 7;

function formatEarnedAt(dateString: string | null | undefined, t: Translate, localeTag: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const days = Math.floor((Date.now() - date.getTime()) / DAY_MS);
  if (days === 0) return t('components.pointsActivity.today');
  if (days === 1) return t('components.pointsActivity.yesterday');
  if (days < WEEK_DAYS) return t('components.pointsActivity.daysAgo', { days });
  return date.toLocaleDateString(localeTag, { day: 'numeric', month: 'short' });
}

interface PointsActivityRowProps {
  transaction: RewardTransactionResponse;
  hasDivider?: boolean;
}

export default function PointsActivityRow({ transaction, hasDivider = false }: PointsActivityRowProps) {
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const { colors } = theme;
  const meta = getRewardEventMeta(transaction.event_type);
  const isGain = transaction.points >= 0;
  const note = transaction.note;
  const looksRaw = !note || /^[+-]?\d+ for /.test(note) || note.includes('_');
  const label = looksRaw ? meta.label : note;
  const when = formatEarnedAt(transaction.earned_at, t, localeTag);
  const points = t('components.pointsActivity.points', { points: `${isGain ? '+' : ''}${transaction.points}` });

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

/**
 * One worker on a leaderboard: rank, initials, name, tasks done and rating, and points. The
 * signed-in worker's own row is tinted and says "(You)". The top three carry a medal beside the
 * number, so the rank is never told by colour alone.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { LeaderboardEntryResponse } from '@civic/api-types';

import Avatar from '../../../components/ui/Avatar';
import Icon from '../../../components/ui/Icon';
import { useT } from '../../../i18n';
import { useTheme } from '../../../theme';

const PODIUM_SIZE = 3;

interface WorkerLeaderboardRowProps {
  entry: Pick<LeaderboardEntryResponse, 'name' | 'total_points' | 'tasks_completed' | 'avg_rating' | 'ward' | 'level_name'>;
  rank: number;
  isMe?: boolean;
  hasDivider?: boolean;
  /** The entry's level ("Skilled") under the name. */
  hasLevel?: boolean;
}

export default function WorkerLeaderboardRow({ entry, rank, isMe = false, hasDivider = false, hasLevel = false }: WorkerLeaderboardRowProps) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const isPodium = rank >= 1 && rank <= PODIUM_SIZE;
  const medalColor = rank === 1 ? colors['saffron-strong'] : rank === 2 ? colors['ink-muted'] : colors.warning;
  const details = [
    t('components.workerLeaderboard.tasks', { count: entry.tasks_completed ?? 0 }),
    entry.avg_rating ? t('components.workerLeaderboard.rating', { rating: entry.avg_rating.toFixed(1) }) : null,
    hasLevel ? entry.level_name : null,
    entry.ward,
  ]
    .filter(Boolean)
    .join(' · ');
  const shownName = entry.name || t('components.workerLeaderboard.fallbackName');
  const name = isMe ? t('components.workerLeaderboard.nameWithYou', { name: shownName }) : shownName;

  return (
    <View
      style={[
        styles.row,
        hasDivider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
        isMe && { backgroundColor: colors['primary-soft'] },
      ]}
      accessible
      accessibilityLabel={t('components.workerLeaderboard.accessibility', {
        rank,
        name,
        details,
        points: entry.total_points ?? 0,
      })}
    >
      <View style={styles.rank}>
        {isPodium ? <Icon name="medal" size={16} color={medalColor} /> : null}
        <Text
          style={[
            theme.type.label,
            theme.fonts.extrabold,
            { color: isPodium ? medalColor : isMe ? colors.primary : colors['ink-muted'] },
          ]}
        >
          {rank}
        </Text>
      </View>
      <Avatar name={entry.name} size={36} tone={isMe ? 'brand' : rank === 1 ? 'saffron' : 'neutral'} />
      <View style={styles.info}>
        <Text style={[theme.type.label, theme.fonts.semibold, { color: isMe ? colors.primary : colors.ink }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={1}>
          {details}
        </Text>
      </View>
      <Text style={[theme.type.label, theme.fonts.extrabold, styles.points, { color: colors.ink }]}>
        {entry.total_points ?? 0}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14 },
  rank: { width: 36, flexDirection: 'row', alignItems: 'center', gap: 2 },
  info: { flex: 1, gap: 1, minWidth: 0 },
  points: { fontVariant: ['tabular-nums'] },
});

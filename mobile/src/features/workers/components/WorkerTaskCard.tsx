/**
 * One task in a worker's lists (Tasks, History): its priority and status, what kind of issue,
 * what is wrong, where and how old. Read out as one sentence. Anything passed as children sits
 * at the bottom of the card (the Accept and Reject buttons on a newly assigned task).
 */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IssueResponse } from '@civic/api-types';
import { getIssuePriorityLabel, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

import Card from '../../../components/ui/Card';
import Icon from '../../../components/ui/Icon';
import Pill, { PriorityPill, StatusPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import { formatTaskAge } from '../workerTask.utils';
import { useLanguage, useT } from '@/i18n';

interface WorkerTaskCardProps {
  task: IssueResponse;
  onPress: () => void;
  /** A date to show instead of the age ("Resolved 3 Dec"). */
  dateLabel?: string | null;
  children?: ReactNode;
}

export default function WorkerTaskCard({ task, onPress, dateLabel, children }: WorkerTaskCardProps) {
  const language = useLanguage();
  const t = useT();
  const theme = useTheme();
  const { colors } = theme;
  const typeLabel = task.custom_issue_type_label || getIssueTypeLabel(task.issue_type, language);
  const when = dateLabel ?? formatTaskAge(task.created_at);
  const place = task.address || t('components.workerTaskCard.noAddress');
  const label = [
    typeLabel,
    task.priority ? t('components.workerTaskCard.priority', { priority: getIssuePriorityLabel(task.priority, language) }) : null,
    task.is_blocked ? t('components.workerTaskCard.blocked') : getIssueStatusLabel(task.status, language),
    task.description,
    place,
    when,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Card onPress={onPress} padding={14} accessibilityLabel={label} style={styles.card}>
      <View style={styles.top}>
        <View style={styles.pills}>
          {task.priority ? <PriorityPill priority={task.priority} /> : null}
          {task.is_blocked ? <Pill label={t('components.workerTaskCard.blocked')} tone="danger" /> : <StatusPill status={task.status} />}
        </View>
        {when ? <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{when}</Text> : null}
      </View>
      <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors['ink-subtle'] }]}>{typeLabel}</Text>
      <Text style={[theme.type.label, theme.fonts.bold, { color: colors.ink }]} numberOfLines={2}>
        {task.description || typeLabel}
      </Text>
      <View style={styles.place}>
        <Icon name="pin" size={13} color={colors['ink-subtle']} />
        <Text style={[theme.type.caption, styles.flex, { color: colors['ink-muted'] }]} numberOfLines={1}>
          {place}
        </Text>
        <Icon name="chevron-right" size={16} color={colors['ink-subtle']} />
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flex: { flex: 1 },
});

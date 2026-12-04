/**
 * One issue in a list: a thumbnail, its status and priority, what is wrong, where, who has
 * it, and its upvotes and comments. Read out as one sentence, so a screen reader does not
 * stop on every part.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueResponse } from '@civic/api-types';
import { getImageUrl, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

import { BASE_URL } from '../../../api/client';
import AppImage from '../../../components/AppImage';
import { PriorityPill, StatusPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';

const THUMB_SIZE = 88;
const ACTIVE_STATUSES = ['assigned', 'in_progress'];

function describeOwner(issue: IssueResponse): string | null {
  const worker = issue.assigned_worker_name;
  if (worker) return ACTIVE_STATUSES.includes(issue.status) ? `With ${worker}` : `Fixed by ${worker}`;
  return issue.status === 'open' ? 'Waiting for a worker' : null;
}

interface IssueCardProps {
  issue: IssueResponse;
  onPress: () => void;
}

export default function IssueCard({ issue, onPress }: IssueCardProps) {
  const theme = useTheme();
  const photo = getImageUrl(issue.before_photos?.[0], BASE_URL);
  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type);
  const place = issue.address || issue.ward || 'Place not given';
  const owner = describeOwner(issue);
  const upvotes = issue.upvote_count || 0;
  const comments = issue.comment_count || 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
        },
        theme.elevation[1],
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${typeLabel}, ${getIssueStatusLabel(issue.status)}. ${issue.description ?? ''}. ${place}. ${upvotes} upvotes, ${comments} comments.`}
    >
      {photo ? (
        <AppImage source={{ uri: photo }} style={[styles.thumb, { borderRadius: theme.radius.md }]} />
      ) : (
        <View
          style={[styles.thumb, styles.placeholder, { backgroundColor: theme.colors['primary-soft'], borderRadius: theme.radius.md }]}
        >
          <Ionicons name="image-outline" size={26} color={theme.colors.primary} />
        </View>
      )}
      <View style={styles.body}>
        <View style={styles.pills}>
          <StatusPill status={issue.status} />
          <PriorityPill priority={issue.priority} />
        </View>
        <Text style={[theme.type.label, { color: theme.colors.ink }]} numberOfLines={2}>
          {issue.description || typeLabel}
        </Text>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={13} color={theme.colors['ink-subtle']} />
          <Text style={[theme.type.caption, styles.flex, { color: theme.colors['ink-muted'] }]} numberOfLines={1}>
            {place}
          </Text>
        </View>
        <View style={styles.meta}>
          {owner ? (
            <Text style={[theme.type.caption, styles.flex, { color: theme.colors['ink-muted'] }]} numberOfLines={1}>
              {owner}
            </Text>
          ) : (
            <View style={styles.flex} />
          )}
          <Ionicons name="arrow-up-circle-outline" size={14} color={theme.colors['ink-subtle']} />
          <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{upvotes}</Text>
          <Ionicons name="chatbubble-outline" size={13} color={theme.colors['ink-subtle']} style={styles.gap} />
          <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{comments}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.85 },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 6, minWidth: 0 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flex: { flex: 1 },
  gap: { marginLeft: 8 },
});

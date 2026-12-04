/**
 * One comment, or a reply to one: avatar, author and role, text, time, and the actions
 * the reader has on it: reply (top-level comments), report (other people's comments),
 * delete (their own, or any comment for an admin; the server checks the admin's scope).
 * Staff see internal notes in the thread, marked as such.
 */

import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueCommentResponse, UserResponse } from '@civic/api-types';
import { formatDate } from '@civic/domain';

import { useTheme, type Theme } from '../../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ACTION_HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 };

interface CommentBubbleProps {
  comment: IssueCommentResponse;
  user: UserResponse | null;
  onReply?: () => void;
  onReport: () => void;
  onDelete: () => void;
  isReply?: boolean;
}

function isAdminRole(role: string | null | undefined): boolean {
  return Boolean(role?.includes('admin'));
}

function roleLabel(role: string | null | undefined): string | null {
  if (role === 'worker') return 'Worker';
  if (isAdminRole(role)) return 'Official';
  return null;
}

function avatarColors(role: string | null | undefined, theme: Theme) {
  if (role === 'worker') return { background: theme.colors['success-soft'], text: theme.colors.success };
  if (isAdminRole(role)) return { background: theme.colors['warning-soft'], text: theme.colors.warning };
  return { background: theme.colors['primary-soft'], text: theme.colors.primary };
}

interface CommentActionProps {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  color: string;
  onPress: () => void;
  theme: Theme;
}

function CommentAction({ icon, label, accessibilityLabel, color, onPress, theme }: CommentActionProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={ACTION_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
    >
      <Ionicons name={icon} size={13} color={color} />
      <Text style={[theme.type.caption, styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export default function CommentBubble({ comment, user, onReply, onReport, onDelete, isReply = false }: CommentBubbleProps) {
  const theme = useTheme();
  const role = comment.author?.role;
  const colors = avatarColors(role, theme);
  const badge = roleLabel(role);
  const authorName = comment.author?.name || 'Resident';
  const isOwn = !!user && comment.author_id === user.id;
  const canDelete = isOwn || isAdminRole(user?.role);
  const avatarSize = isReply ? 28 : 36;

  return (
    <View style={[styles.row, { gap: theme.space[3] }]}>
      <View
        style={[
          styles.avatar,
          { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: colors.background },
        ]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text style={[styles.avatarText, { color: colors.text, fontSize: isReply ? 12 : 14 }]}>
          {authorName.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: comment.is_internal ? theme.colors['warning-soft'] : theme.colors['surface-alt'],
              borderColor: comment.is_internal ? theme.colors.warning : theme.colors.border,
              borderRadius: theme.radius.lg,
              padding: theme.space[3],
            },
          ]}
        >
          <View style={[styles.bubbleHeader, { gap: theme.space[2] }]}>
            <Text style={[theme.type.label, { color: theme.colors.ink }]} numberOfLines={1}>
              {isOwn ? 'You' : authorName}
            </Text>
            {badge && (
              <View style={[styles.pill, { backgroundColor: colors.background, borderRadius: theme.radius.xs }]}>
                <Text style={[styles.pillText, { color: colors.text }]}>{badge}</Text>
              </View>
            )}
            {comment.is_internal && (
              <View style={[styles.pill, { backgroundColor: theme.colors.surface, borderRadius: theme.radius.xs }]}>
                <Text style={[styles.pillText, { color: theme.colors.warning }]}>Internal note</Text>
              </View>
            )}
          </View>
          <Text style={[theme.type.body, { color: theme.colors.ink }]}>{comment.body}</Text>
        </View>

        <View style={[styles.footer, { gap: theme.space[4] }]}>
          <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>
            {formatDate(comment.created_at, 'en-IN')}
          </Text>
          {!isReply && onReply && (
            <CommentAction
              icon="return-down-forward-outline"
              label="Reply"
              accessibilityLabel={`Reply to ${authorName}`}
              color={theme.colors.primary}
              onPress={onReply}
              theme={theme}
            />
          )}
          {!isOwn && (
            <CommentAction
              icon="flag-outline"
              label="Report"
              accessibilityLabel={`Report the comment by ${authorName}`}
              color={theme.colors['ink-subtle']}
              onPress={onReport}
              theme={theme}
            />
          )}
          {canDelete && (
            <CommentAction
              icon="trash-outline"
              label="Delete"
              accessibilityLabel={isOwn ? 'Delete your comment' : `Delete the comment by ${authorName}`}
              color={theme.colors.danger}
              onPress={onDelete}
              theme={theme}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  avatar: { justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: 2 },
  avatarText: { fontWeight: '700' },
  content: { flex: 1, minWidth: 0 },
  bubble: { borderWidth: StyleSheet.hairlineWidth },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 },
  pill: { paddingHorizontal: 6, paddingVertical: 2 },
  pillText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 6, paddingLeft: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
  actionPressed: { opacity: 0.6 },
  actionText: { fontWeight: '600' },
});

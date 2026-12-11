/**
 * One comment, or a reply to one: avatar, author and role, text, time, and the actions
 * the reader has on it: reply (top-level comments), report (other people's comments),
 * delete (their own, or any comment for an admin; the server checks the admin's scope).
 * Staff see internal notes in the thread, marked as such.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IssueCommentResponse, UserResponse } from '@civic/api-types';
import { formatDate } from '@civic/domain';

import { useLocaleTag, useT, type Translate } from '@/i18n';

import Icon, { type IconName } from '../../../components/ui/Icon';
import { useTheme, type Theme } from '../../../theme';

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

function roleLabel(role: string | null | undefined, t: Translate): string | null {
  if (role === 'worker') return t('issue.comments.badgeWorker');
  if (isAdminRole(role)) return t('issue.comments.badgeOfficial');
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
      <Icon name={icon} size={13} color={color} />
      <Text style={[theme.type.caption, theme.fonts.semibold, { color }]}>{label}</Text>
    </Pressable>
  );
}

export default function CommentBubble({ comment, user, onReply, onReport, onDelete, isReply = false }: CommentBubbleProps) {
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const role = comment.author?.role;
  const colors = avatarColors(role, theme);
  const badge = roleLabel(role, t);
  const authorName = comment.author?.name || t('issue.comments.anonymousAuthor');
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
        <Text style={[theme.fonts.bold, { color: colors.text, fontSize: isReply ? 12 : 14 }]}>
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
              borderRadius: theme.radius.md,
              padding: theme.space[3],
            },
          ]}
        >
          <View style={[styles.bubbleHeader, { gap: theme.space[2] }]}>
            <Text style={[theme.type.label, theme.fonts.bold, { color: theme.colors.ink }]} numberOfLines={1}>
              {isOwn ? t('issue.comments.you') : authorName}
            </Text>
            {badge && (
              <View style={[styles.pill, { backgroundColor: colors.background, borderRadius: theme.radius.xs }]}>
                <Text style={[theme.type.caption, theme.fonts.bold, { color: colors.text }]}>{badge}</Text>
              </View>
            )}
            {comment.is_internal && (
              <View style={[styles.pill, { backgroundColor: theme.colors.surface, borderRadius: theme.radius.xs }]}>
                <Text style={[theme.type.caption, theme.fonts.bold, { color: theme.colors.warning }]}>{t('issue.comments.internalNote')}</Text>
              </View>
            )}
          </View>
          <Text style={[theme.type.body, { color: theme.colors.ink }]}>{comment.body}</Text>
        </View>

        <View style={[styles.footer, { gap: theme.space[4] }]}>
          <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>
            {formatDate(comment.created_at, localeTag)}
          </Text>
          {!isReply && onReply && (
            <CommentAction
              icon="message"
              label={t('issue.comments.reply')}
              accessibilityLabel={t('issue.comments.replyTo', { name: authorName })}
              color={theme.colors.primary}
              onPress={onReply}
              theme={theme}
            />
          )}
          {!isOwn && (
            <CommentAction
              icon="flag"
              label={t('issue.comments.report')}
              accessibilityLabel={t('issue.comments.reportBy', { name: authorName })}
              color={theme.colors['ink-subtle']}
              onPress={onReport}
              theme={theme}
            />
          )}
          {canDelete && (
            <CommentAction
              icon="trash"
              label={t('common.actions.delete')}
              accessibilityLabel={isOwn ? t('issue.comments.deleteOwn') : t('issue.comments.deleteBy', { name: authorName })}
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
  content: { flex: 1, minWidth: 0 },
  bubble: { borderWidth: StyleSheet.hairlineWidth },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 },
  pill: { paddingHorizontal: 8, paddingVertical: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 6, paddingLeft: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
  actionPressed: { opacity: 0.6 },
});

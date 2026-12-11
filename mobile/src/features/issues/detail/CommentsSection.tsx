/**
 * The comment threads under an issue and the box to add one or reply.
 *
 * Anyone who can open the issue reads its public comments and may add one; staff also
 * see internal notes. While the thread loads it shows a skeleton shaped like comments;
 * a failed load says so instead of "No comments yet", and when the server refused (403)
 * there is no box inviting a comment it would refuse.
 */

import { useState, type Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import type { UserResponse } from '@civic/api-types';

import { useT } from '@/i18n';

import { SkeletonBlock } from '../../../components/Skeleton';
import Icon from '../../../components/ui/Icon';
import IconTile from '../../../components/ui/IconTile';
import { useTheme } from '../../../theme';
import CommentBubble from './CommentBubble';
import type { CommentsLoadError, CommentThread } from './useIssueDetail';

const SKELETON_ROWS = 3;
const SEND_SIZE = 48;

interface ReplyTarget {
  commentId: string;
  authorName: string;
}

interface CommentsSectionProps {
  threads: CommentThread[];
  isLoading: boolean;
  loadError: CommentsLoadError | null;
  user: UserResponse | null;
  /** Resolves true when the comment was posted. */
  onPost: (text: string, parentId: string | null) => Promise<boolean>;
  onReport: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  /** Receives the comment box, so the screen's Comment button can focus it. */
  inputRef?: Ref<TextInputInstance>;
}

function countComments(threads: readonly CommentThread[]): number {
  return threads.reduce((count, thread) => count + 1 + countComments(thread.replies ?? []), 0);
}

function CommentsSkeleton() {
  const t = useT();
  return (
    <View accessibilityLabel={t('issue.comments.loading')} accessibilityRole="progressbar">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <SkeletonBlock width={36} height={36} radius={18} />
          <View style={styles.skeletonText}>
            <SkeletonBlock width="40%" height={12} />
            <SkeletonBlock width="90%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function CommentsSection({
  threads,
  isLoading,
  loadError,
  user,
  onPost,
  onReport,
  onDelete,
  inputRef,
}: CommentsSectionProps) {
  const theme = useTheme();
  const t = useT();
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  const commentCount = countComments(threads);
  const canPost = !!draft.trim() && !isPosting;

  const post = async () => {
    if (!canPost) return;
    setIsPosting(true);
    // The text stays in the box when posting fails, so it can be retried without retyping.
    const isPosted = await onPost(draft.trim(), replyTarget?.commentId ?? null);
    setIsPosting(false);
    if (!isPosted) return;
    setDraft('');
    setReplyTarget(null);
  };

  const bubble = (comment: CommentThread, isReply: boolean) => (
    <CommentBubble
      comment={comment}
      user={user}
      isReply={isReply}
      onReply={isReply ? undefined : () => setReplyTarget({ commentId: comment.id, authorName: comment.author?.name || t('issue.comments.anonymousAuthor') })}
      onReport={() => onReport(comment.id)}
      onDelete={() => onDelete(comment.id)}
    />
  );

  return (
    <View
      style={[
        styles.section,
        theme.elevation[1],
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.space[4],
        },
      ]}
    >
      <View style={[styles.header, { gap: theme.space[2] }]}>
        <Icon name="messages" size={18} color={theme.colors['ink-muted']} />
        <Text style={[theme.type.heading, theme.fonts.bold, { color: theme.colors.ink }]} accessibilityRole="header">
          {t('issue.comments.title')}
        </Text>
        {!loadError && !isLoading && commentCount > 0 && (
          <View style={[styles.countPill, { backgroundColor: theme.colors['neutral-soft'], borderRadius: theme.radius.full }]}>
            <Text style={[theme.type.caption, theme.fonts.bold, { color: theme.colors['ink-muted'] }]}>{commentCount}</Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <CommentsSkeleton />
      ) : loadError ? (
        <View style={styles.empty}>
          <IconTile icon="lock" tone="neutral" size={48} />
          <Text style={[theme.type.body, styles.emptyText, { color: theme.colors['ink-muted'] }]}>
            {loadError === 'forbidden'
              ? t('issue.comments.forbidden')
              : t('issue.comments.loadFailed')}
          </Text>
        </View>
      ) : threads.length === 0 ? (
        <View style={styles.empty}>
          <IconTile icon="message" tone="primary" size={48} />
          <Text style={[theme.type.body, styles.emptyText, { color: theme.colors['ink-muted'] }]}>
            {t('issue.comments.empty')}
          </Text>
        </View>
      ) : (
        // No entering animation: on web Reanimated left the row absolutely positioned when the
        // thread refetched during it, and the comment box was drawn over the new comment.
        threads.map((thread) => (
          <View key={thread.id}>
            {bubble(thread, false)}
            {(thread.replies ?? []).length > 0 && (
              <View style={[styles.replies, { borderLeftColor: theme.colors.border }]}>
                {(thread.replies ?? []).map((reply) => (
                  <View key={reply.id}>{bubble(reply, true)}</View>
                ))}
              </View>
            )}
          </View>
        ))
      )}

      {replyTarget && (
        <View
          style={[
            styles.replyingBar,
            { backgroundColor: theme.colors['primary-soft'], borderRadius: theme.radius.md },
          ]}
        >
          <Icon name="message" size={14} color={theme.colors.primary} />
          <Text style={[theme.type.label, styles.replyingText, { color: theme.colors.primary }]} numberOfLines={1}>
            {t('issue.comments.replyingTo', { name: replyTarget.authorName })}
          </Text>
          <Pressable
            onPress={() => setReplyTarget(null)}
            hitSlop={14}
            accessibilityRole="button"
            accessibilityLabel={t('issue.comments.cancelReply')}
          >
            <Icon name="x-circle" size={20} color={theme.colors['ink-subtle']} />
          </Pressable>
        </View>
      )}

      {!isLoading && loadError !== 'forbidden' && (
        <View style={[styles.inputRow, { borderTopColor: theme.colors.divider, gap: theme.space[2] }]}>
          <View
            style={[
              styles.inputBox,
              { borderColor: theme.colors.border, backgroundColor: theme.colors['surface-alt'], borderRadius: theme.radius.xl },
            ]}
          >
            <TextInput
              ref={inputRef}
              style={[theme.type.body, styles.input, { color: theme.colors.ink }]}
              placeholder={
                replyTarget
                  ? t('issue.comments.replyPlaceholder', { name: replyTarget.authorName })
                  : t('issue.comments.placeholder')
              }
              placeholderTextColor={theme.colors['ink-subtle']}
              accessibilityLabel={
                replyTarget ? t('issue.comments.replyTo', { name: replyTarget.authorName }) : t('issue.comments.add')
              }
              value={draft}
              onChangeText={setDraft}
              maxLength={2000}
              multiline
            />
          </View>
          <Pressable
            style={[styles.send, { backgroundColor: theme.colors.primary }, !canPost && styles.sendDisabled]}
            onPress={post}
            disabled={!canPost}
            accessibilityRole="button"
            accessibilityLabel={replyTarget ? t('issue.comments.sendReply') : t('issue.comments.send')}
            accessibilityState={{ disabled: !canPost, busy: isPosting }}
          >
            {isPosting ? (
              <ActivityIndicator size="small" color={theme.colors['on-primary']} />
            ) : (
              <Icon name="send" size={18} color={theme.colors['on-primary']} />
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 12, borderWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  countPill: { paddingHorizontal: 8, paddingVertical: 2 },
  skeletonRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  skeletonText: { flex: 1, gap: 8, paddingTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyText: { textAlign: 'center', maxWidth: 300 },
  replies: { marginLeft: 18, paddingLeft: 14, borderLeftWidth: 2, marginBottom: 4 },
  replyingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  replyingText: { flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 12, marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  inputBox: { flex: 1, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, minHeight: SEND_SIZE },
  input: { maxHeight: 120, padding: 0 },
  send: { width: SEND_SIZE, height: SEND_SIZE, borderRadius: SEND_SIZE / 2, justifyContent: 'center', alignItems: 'center' },
  sendDisabled: { opacity: 0.4 },
});

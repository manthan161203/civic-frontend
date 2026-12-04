/**
 * The comment threads under an issue and the box to add one or reply.
 *
 * A failed load says so instead of "No comments yet. Be the first!", and when
 * the server refused (403) there is no box inviting a comment it would refuse.
 */

import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { UserResponse } from '@civic/api-types';

import { Colors } from '../../../theme';
import CommentBubble from './CommentBubble';
import type { CommentsLoadError, CommentThread } from './useIssueDetail';

interface ReplyTarget {
  commentId: string;
  authorName: string;
}

interface CommentsSectionProps {
  threads: CommentThread[];
  loadError: CommentsLoadError | null;
  user: UserResponse | null;
  /** Resolves true when the comment was posted. */
  onPost: (text: string, parentId: string | null) => Promise<boolean>;
  onDelete: (commentId: string) => void;
}

export default function CommentsSection({ threads, loadError, user, onPost, onDelete }: CommentsSectionProps) {
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  const commentCount = threads.reduce((count, thread) => count + 1 + (thread.replies?.length || 0), 0);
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

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Ionicons name="chatbubbles-outline" size={16} color="#374151" />
        <Text style={styles.headerText}>{loadError ? 'Comments' : `${commentCount} Comments`}</Text>
      </View>

      {loadError ? (
        <View style={styles.empty}>
          <Ionicons name="lock-closed-outline" size={28} color={Colors.textDisabled} />
          <Text style={styles.emptyText}>
            {loadError === 'forbidden'
              ? 'Comments on this issue are visible only to the people working on it.'
              : 'Could not load comments. Pull down to try again.'}
          </Text>
        </View>
      ) : threads.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="chatbubble-ellipses-outline" size={32} color="#d1d5db" />
          <Text style={styles.emptyText}>No comments yet. Be the first!</Text>
        </View>
      ) : (
        threads.map((thread) => (
          <View key={thread.id} style={styles.thread}>
            <CommentBubble
              comment={thread}
              user={user}
              onReply={() => setReplyTarget({ commentId: thread.id, authorName: thread.author?.name || 'User' })}
              onDelete={() => onDelete(thread.id)}
            />
            {(thread.replies || []).length > 0 && (
              <View style={styles.replies}>
                <View style={styles.replyConnector} />
                <View style={styles.replyList}>
                  {(thread.replies || []).map((reply) => (
                    <CommentBubble
                      key={reply.id}
                      comment={reply}
                      user={user}
                      isReply
                      onDelete={() => onDelete(reply.id)}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        ))
      )}

      {replyTarget && (
        <View style={styles.replyingBar}>
          <View style={styles.replyingLabel}>
            <Ionicons name="return-down-forward-outline" size={14} color="#1a56db" />
            <Text style={styles.replyingText}>Replying to {replyTarget.authorName}</Text>
          </View>
          <TouchableOpacity onPress={() => setReplyTarget(null)} accessibilityRole="button" accessibilityLabel="Cancel reply">
            <Ionicons name="close-circle" size={18} color="#9ca3af" />
          </TouchableOpacity>
        </View>
      )}

      {loadError !== 'forbidden' && (
        <View style={styles.inputRow}>
          <View style={styles.inputAvatar}>
            <Text style={styles.inputAvatarText}>{user?.name?.charAt(0)?.toUpperCase() || '?'}</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput
              style={styles.input}
              placeholder={replyTarget ? `Reply to ${replyTarget.authorName}…` : 'Write a comment…'}
              placeholderTextColor="#9ca3af"
              value={draft}
              onChangeText={setDraft}
              multiline
              returnKeyType="default"
            />
            <TouchableOpacity
              style={[styles.send, !canPost && styles.sendDisabled]}
              onPress={post}
              disabled={!canPost}
              accessibilityRole="button"
              accessibilityLabel="Send comment"
            >
              {isPosting ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={15} color="#fff" />}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#fff', marginTop: 12, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  headerText: { fontSize: 13, fontWeight: '700', color: '#374151', textTransform: 'uppercase', letterSpacing: 0.5 },
  thread: { marginBottom: 4 },
  empty: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },
  replies: { flexDirection: 'row', marginLeft: 17, marginTop: 2, marginBottom: 6 },
  replyConnector: { width: 2, backgroundColor: '#e2e8f0', borderRadius: 1, marginRight: 14, marginTop: 4, marginBottom: 4 },
  replyList: { flex: 1 },
  replyingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#1a56db',
  },
  replyingLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  replyingText: { fontSize: 12, color: '#1a56db', fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    paddingBottom: 12,
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 8,
  },
  inputAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginBottom: 2,
  },
  inputAvatarText: { fontSize: 14, fontWeight: '700', color: '#1a56db' },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    backgroundColor: '#f8fafc',
  },
  input: { flex: 1, fontSize: 14, color: '#111827', maxHeight: 100, paddingTop: 4, paddingBottom: 4 },
  send: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1a56db',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  sendDisabled: { opacity: 0.4 },
});

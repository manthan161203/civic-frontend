/** One comment, or a reply to one: avatar, author and role, text, time, reply and delete. */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueCommentResponse, UserResponse } from '@civic/api-types';

import { formatDate } from '../../../utils/dateUtils';

const AVATAR_COLORS: Record<string, { background: string; text: string }> = {
  citizen: { background: '#dbeafe', text: '#1a56db' },
  worker: { background: '#d1fae5', text: '#065f46' },
  admin: { background: '#fef3c7', text: '#92400e' },
};

const ROLE_BADGES: Record<string, { background: string; text: string; label: string }> = {
  worker: { background: '#d1fae5', text: '#065f46', label: 'Worker' },
  admin: { background: '#fef3c7', text: '#92400e', label: 'Admin' },
};

interface CommentBubbleProps {
  comment: IssueCommentResponse;
  user: UserResponse | null;
  onReply?: () => void;
  onDelete: () => void;
  isReply?: boolean;
}

export default function CommentBubble({ comment, user, onReply, onDelete, isReply = false }: CommentBubbleProps) {
  const role = comment.author?.role || 'citizen';
  const colors = AVATAR_COLORS[role] || AVATAR_COLORS.citizen;
  const roleBadge = ROLE_BADGES[role];
  const canDelete = comment.author?.id === user?.id || !!user?.role?.includes('admin');
  const avatarSize = isReply ? 28 : 34;

  return (
    <View style={[styles.row, isReply && styles.replyRow]}>
      <View
        style={[
          styles.avatar,
          { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.avatarText, { color: colors.text, fontSize: isReply ? 12 : 14 }]}>
          {comment.author?.name?.charAt(0)?.toUpperCase() || '?'}
        </Text>
      </View>

      <View style={styles.bubble}>
        <View style={styles.bubbleHeader}>
          <Text style={styles.authorName}>{comment.author?.name || 'User'}</Text>
          {roleBadge && (
            <View style={[styles.rolePill, { backgroundColor: roleBadge.background }]}>
              <Text style={[styles.rolePillText, { color: roleBadge.text }]}>{roleBadge.label}</Text>
            </View>
          )}
        </View>
        <Text style={styles.bodyText}>{comment.body}</Text>
        <View style={styles.footer}>
          <Text style={styles.timeText}>{formatDate(comment.created_at, 'en-IN')}</Text>
          {!isReply && onReply && (
            <TouchableOpacity onPress={onReply} style={styles.replyButton} accessibilityRole="button">
              <Ionicons name="return-down-forward-outline" size={12} color="#1a56db" />
              <Text style={styles.replyButtonText}>Reply</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {canDelete && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={onDelete}
          accessibilityRole="button"
          accessibilityLabel="Delete comment"
        >
          <Ionicons name="trash-outline" size={13} color="#ef4444" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  replyRow: { marginBottom: 8 },
  avatar: { justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: 2 },
  avatarText: { fontWeight: '700' },
  bubble: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  authorName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  rolePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  rolePillText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  bodyText: { fontSize: 14, color: '#374151', lineHeight: 20 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
  timeText: { fontSize: 11, color: '#9ca3af' },
  replyButton: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  replyButtonText: { fontSize: 11, fontWeight: '600', color: '#1a56db' },
  deleteButton: { padding: 6, alignSelf: 'flex-start', marginTop: 2 },
});

/** Upvote, bookmark, flag and share: the actions any reader has. */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

interface ActionBarProps {
  upvoteCount: number;
  isUpvoted: boolean;
  isBookmarked: boolean;
  isBookmarkBusy: boolean;
  onUpvote: () => void;
  onBookmark: () => void;
  onFlag: () => void;
  onShare: () => void;
}

export default function ActionBar({
  upvoteCount,
  isUpvoted,
  isBookmarked,
  isBookmarkBusy,
  onUpvote,
  onBookmark,
  onFlag,
  onShare,
}: ActionBarProps) {
  return (
    <View style={styles.row}>
      <TouchableOpacity style={styles.button} onPress={onUpvote} accessibilityRole="button" accessibilityLabel="Upvote">
        <Ionicons name={isUpvoted ? 'arrow-up' : 'arrow-up-outline'} size={18} color={isUpvoted ? '#1a56db' : '#374151'} />
        <Text style={[styles.text, isUpvoted && styles.textActive]}>{upvoteCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={onBookmark} disabled={isBookmarkBusy} accessibilityRole="button">
        <Ionicons
          name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
          size={18}
          color={isBookmarked ? '#1a56db' : '#374151'}
        />
        <Text style={[styles.text, isBookmarked && styles.textActive]}>{isBookmarked ? 'Saved' : 'Save'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={onFlag} accessibilityRole="button">
        <Ionicons name="flag-outline" size={18} color="#374151" />
        <Text style={styles.text}>Flag</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={onShare} accessibilityRole="button">
        <Ionicons name="share-social-outline" size={18} color="#374151" />
        <Text style={styles.text}>Share</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  text: { fontSize: 13, color: '#374151' },
  textActive: { color: '#1a56db', fontWeight: '600' },
});

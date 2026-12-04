/** Under a resolved issue in the citizen's own list: rate the fix, and close the issue. */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueResponse } from '@civic/api-types';

import { useTheme } from '../../../theme';

const STARS = [1, 2, 3, 4, 5];

interface ResolvedIssueActionsProps {
  issue: IssueResponse;
  onRate: (issue: IssueResponse, stars: number) => void;
  onClose: (issue: IssueResponse) => void;
}

export default function ResolvedIssueActions({ issue, onRate, onClose }: ResolvedIssueActionsProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {!issue.citizen_rating ? (
        <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="Rate the fix">
          {STARS.map((star) => (
            <Pressable
              key={star}
              onPress={() => onRate(issue, star)}
              style={styles.star}
              accessibilityRole="radio"
              accessibilityLabel={`${star} of 5 stars`}
            >
              <Ionicons name="star-outline" size={22} color={theme.colors.warning} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.flex} />
      )}
      <Pressable
        style={({ pressed }) => [
          styles.close,
          { backgroundColor: theme.colors.success, borderRadius: theme.radius.md },
          pressed && styles.pressed,
        ]}
        onPress={() => onClose(issue)}
        accessibilityRole="button"
        accessibilityLabel="Close this issue, it is fixed"
      >
        <Ionicons name="checkmark-circle" size={18} color={theme.colors['on-solid']} />
        <Text style={[theme.type.label, { color: theme.colors['on-solid'] }]}>It is fixed</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: 16,
    paddingTop: 6,
  },
  stars: { flexDirection: 'row' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  close: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14 },
  pressed: { opacity: 0.8 },
});

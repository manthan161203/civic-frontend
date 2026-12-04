/** Under a resolved issue in the citizen's own list: rate it, and close it. */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueResponse } from '@civic/api-types';

import { Colors, Radius, Spacing, Typography } from '../../../theme';

const STARS = [1, 2, 3, 4, 5];

interface ResolvedIssueActionsProps {
  issue: IssueResponse;
  onRate: (issue: IssueResponse, stars: number) => void;
  onClose: (issue: IssueResponse) => void;
}

export default function ResolvedIssueActions({ issue, onRate, onClose }: ResolvedIssueActionsProps) {
  return (
    <View style={styles.row}>
      {!issue.citizen_rating && (
        <View style={styles.stars}>
          {STARS.map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => onRate(issue, star)}
              style={styles.star}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Rate ${star} of 5`}
            >
              <Ionicons name="star" size={20} color={Colors.warning} />
            </TouchableOpacity>
          ))}
        </View>
      )}
      <TouchableOpacity style={styles.closeButton} onPress={() => onClose(issue)} accessibilityRole="button">
        <Ionicons name="checkmark-circle" size={18} color={Colors.white} />
        <Text style={styles.closeText}>Close</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    gap: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stars: { flexDirection: 'row', gap: Spacing.xs },
  star: { padding: Spacing.xs },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.worker,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.xs,
    minHeight: 36,
  },
  closeText: { color: Colors.white, fontSize: 13, fontWeight: Typography.semibold },
});

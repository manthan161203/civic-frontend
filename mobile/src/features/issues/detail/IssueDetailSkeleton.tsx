/** The issue screen's shape while it loads: photo, pills, text, the status card, comments. */

import { StyleSheet, View } from 'react-native';

import { SkeletonBlock } from '../../../components/Skeleton';
import { useTheme } from '../../../theme';

export default function IssueDetailSkeleton() {
  const theme = useTheme();
  const card = [styles.card, { backgroundColor: theme.colors.surface }];
  return (
    <View
      style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading the issue"
    >
      <SkeletonBlock height={240} radius={0} />
      <View style={card}>
        <View style={styles.row}>
          <SkeletonBlock width={80} height={22} radius={11} />
          <SkeletonBlock width={64} height={22} radius={11} />
        </View>
        <SkeletonBlock width="90%" height={18} />
        <SkeletonBlock width="70%" height={18} />
        <SkeletonBlock width="50%" height={12} />
      </View>
      <View style={card}>
        <SkeletonBlock width={96} height={22} radius={11} />
        <SkeletonBlock width="60%" height={14} />
        <SkeletonBlock height={24} />
        <SkeletonBlock width="80%" height={14} />
      </View>
      <View style={card}>
        <SkeletonBlock width={120} height={16} />
        <SkeletonBlock height={56} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { marginTop: 8, padding: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
});

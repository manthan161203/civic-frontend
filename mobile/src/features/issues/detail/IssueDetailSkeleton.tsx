/**
 * The issue screen's shape while it loads: the photo hero, then the sheet with the chips, the
 * title, the three facts, the progress card and the comments, under the screen's top bar
 * (IssueTopBar, which places itself), whose back button is live already.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';

import { SkeletonBlock } from '../../../components/Skeleton';
import { useTheme } from '../../../theme';

export const HERO_HEIGHT = 280;
export const SHEET_OVERLAP = 28;

interface IssueDetailSkeletonProps {
  topBar?: ReactNode;
  /** Room left at the top for the bar. */
  topBarHeight: number;
}

export default function IssueDetailSkeleton({ topBar, topBarHeight }: IssueDetailSkeletonProps) {
  const theme = useTheme();
  const t = useT();
  const card = [
    styles.card,
    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
  ];
  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.canvas }]}>
      <View accessibilityRole="progressbar" accessibilityLabel={t('issue.detail.loading')} style={styles.fill}>
        <View style={{ height: topBarHeight }} />
        <SkeletonBlock height={HERO_HEIGHT} radius={0} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.canvas,
              borderTopLeftRadius: SHEET_OVERLAP,
              borderTopRightRadius: SHEET_OVERLAP,
            },
          ]}
        >
          <View style={styles.row}>
            <SkeletonBlock width={88} height={24} radius={12} />
            <SkeletonBlock width={72} height={24} radius={12} />
          </View>
          <SkeletonBlock width="90%" height={22} />
          <SkeletonBlock width="60%" height={22} />
          <SkeletonBlock width="50%" height={14} />
          <View style={styles.row}>
            <SkeletonBlock width="31%" height={56} radius={16} />
            <SkeletonBlock width="31%" height={56} radius={16} />
            <SkeletonBlock width="31%" height={56} radius={16} />
          </View>
          <View style={card}>
            <SkeletonBlock width={96} height={18} />
            <SkeletonBlock width="70%" height={14} />
            <SkeletonBlock width="60%" height={14} />
            <SkeletonBlock width="65%" height={14} />
          </View>
        </View>
      </View>
      {topBar}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { marginTop: -SHEET_OVERLAP, padding: 20, gap: 12 },
  row: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  card: { padding: 16, gap: 12, borderWidth: StyleSheet.hairlineWidth },
});

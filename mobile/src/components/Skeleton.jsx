/**
 * Loading placeholders.
 *
 * The app had none. Nine screens replaced their entire contents with
 * `<ActivityIndicator style={{flex:1}}/>` — which wipes the header, the tab
 * context and any list already on screen, so a refresh looked like a navigation
 * event. Four more dropped a spinner into the list area.
 *
 * A skeleton reserves the layout, so nothing jumps when data lands, and it
 * tells the user what shape of thing is coming.
 *
 * It pulses on Reanimated's UI thread, holds still when the system asks for reduced motion,
 * and appears only after SKELETON_DELAY_MS, so a fast load shows no flash.
 */

import { useEffect, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SKELETON_DELAY_MS, SKELETON_SHIMMER_MS } from '@civic/ui-tokens';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { timingConfig } from '../lib/motion';

const DIM_OPACITY = 0.35;
const BRIGHT_OPACITY = 0.75;

/** False until ``delayMs`` has passed since mount. */
function useDelayedVisibility(delayMs) {
  const [isVisible, setIsVisible] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return isVisible;
}

/**
 * @param {{ width?: number|string, height?: number, radius?: number, style?: object, delayMs?: number }} props
 */
export function SkeletonBlock({
  width = '100%',
  height = 12,
  radius = 6,
  style,
  delayMs = SKELETON_DELAY_MS,
}) {
  const theme = useTheme();
  const isReducedMotion = useReducedMotion();
  const isVisible = useDelayedVisibility(delayMs);
  const opacity = useSharedValue(DIM_OPACITY);

  useEffect(() => {
    if (!isVisible || isReducedMotion) return undefined;
    opacity.set(withRepeat(
      withTiming(BRIGHT_OPACITY, timingConfig(SKELETON_SHIMMER_MS / 2)),
      -1,
      true,
    ));
    return () => cancelAnimation(opacity);
  }, [isVisible, isReducedMotion, opacity]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius },
        isVisible && { backgroundColor: theme.colors.border },
        pulseStyle,
        style,
      ]}
    />
  );
}

/**
 * A placeholder shaped like `IssueCard` — photo block, two lines, a badge row.
 *
 * Matching the real row matters: a generic grey bar that is the wrong height
 * still causes the jump a skeleton exists to prevent.
 */
export function IssueCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <SkeletonBlock width={88} height={88} radius={8} />
      <View style={styles.cardBody}>
        <SkeletonBlock width="82%" height={13} />
        <SkeletonBlock width="55%" height={11} style={{ marginTop: 8 }} />
        <View style={styles.badgeRow}>
          <SkeletonBlock width={58} height={18} radius={9} />
          <SkeletonBlock width={44} height={18} radius={9} />
        </View>
      </View>
    </View>
  );
}

/** @param {{ count?: number, label?: string }} props */
export function IssueListSkeleton({ count = 5, label }) {
  const t = useT();
  return (
    <View
      // Announced once, politely, rather than a dozen elements each saying
      // "loading" — or silence, which is what a bare ActivityIndicator gives a
      // screen-reader user.
      accessible
      accessibilityRole={Platform.OS === 'ios' ? 'text' : 'none'}
      accessibilityLabel={label ?? t('components.skeleton.loadingIssues')}
      accessibilityState={{ busy: true }}
    >
      {Array.from({ length: count }, (_, i) => (
        <IssueCardSkeleton key={i} />
      ))}
    </View>
  );
}

/** Stat tiles, for the worker dashboard and the rewards screens. */
export function StatsSkeleton({ count = 4 }) {
  const theme = useTheme();
  return (
    <View style={styles.statsRow}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.statTile, { backgroundColor: theme.colors.surface }]}>
          <SkeletonBlock width="60%" height={9} />
          <SkeletonBlock width="45%" height={20} style={{ marginTop: 8 }} />
        </View>
      ))}
    </View>
  );
}

/** Generic rows, for lists that are not issue cards (notifications, shifts). */
export function ListSkeleton({ count = 6 }) {
  return (
    <View>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          <SkeletonBlock width={32} height={32} radius={16} />
          <View style={styles.rowBody}>
            <SkeletonBlock width="70%" height={12} />
            <SkeletonBlock width="40%" height={10} style={{ marginTop: 6 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
  },
  cardBody: { flex: 1, justifyContent: 'center' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  statTile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 12,
    padding: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowBody: { flex: 1 },
});

export default SkeletonBlock;

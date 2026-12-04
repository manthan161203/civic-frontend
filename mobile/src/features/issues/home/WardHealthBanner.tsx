/** The citizen's ward health score (the same formula as the public leaderboard). */

import { StyleSheet, Text, View } from 'react-native';
import type { WardHealthResponse } from '@civic/api-types';

import { Colors, Radius, Shadow, Spacing, Typography } from '../../../theme';

const HEALTHY_SCORE = 80;
const FAIR_SCORE = 50;

function scoreColor(score: number): string {
  if (score >= HEALTHY_SCORE) return Colors.worker;
  if (score >= FAIR_SCORE) return Colors.warning;
  return Colors.danger;
}

export default function WardHealthBanner({ health }: { health: WardHealthResponse | null }) {
  if (!health) return null;
  const color = scoreColor(health.score);

  return (
    <View style={[styles.container, { borderLeftColor: color }]}>
      <View style={styles.left}>
        <Text style={styles.label}>Ward health</Text>
        <Text style={styles.wardName} numberOfLines={1}>
          {health.ward || 'Your ward'}
        </Text>
        <Text style={styles.counts}>
          {health.open_issues} open · {health.resolved_issues} resolved
        </Text>
      </View>
      <View style={[styles.bubble, { backgroundColor: `${color}22` }]}>
        <Text style={[styles.score, { color }]}>{Math.round(health.score)}</Text>
        <Text style={[styles.scoreLabel, { color }]}>score</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginTop: 10,
    marginBottom: Spacing.xs,
    borderRadius: Radius.md,
    padding: 14,
    borderLeftWidth: 4,
    ...Shadow.sm,
  },
  left: { flex: 1 },
  label: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  wardName: { fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.textPrimary, marginTop: 2 },
  counts: { fontSize: Typography.sm, color: Colors.textMuted, marginTop: 2 },
  bubble: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  score: { fontSize: Typography.xl, fontWeight: Typography.extrabold },
  scoreLabel: { fontSize: 9, fontWeight: Typography.semibold, textTransform: 'uppercase' },
});

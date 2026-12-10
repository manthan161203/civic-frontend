/**
 * The citizen's ward health score as a ring (the same formula as the public leaderboard), on a
 * raised card that overlaps the home header, with the open and resolved counts beside it. The
 * score is also written out and named ("Good", "Fair", "Needs attention"), so the colour never
 * carries it alone. Nothing else is shown: the API gives no rank or trend, so none is invented.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { WardHealthResponse } from '@civic/api-types';
import type { Tone } from '@civic/ui-tokens';

import Card from '../../../components/ui/Card';
import ProgressRing from '../../../components/ui/ProgressRing';
import { useTheme } from '../../../theme';

const HEALTHY_SCORE = 80;
const FAIR_SCORE = 50;
const MAX_SCORE = 100;

function describeScore(score: number): { tone: Tone; label: string } {
  if (score >= HEALTHY_SCORE) return { tone: 'success', label: 'Good' };
  if (score >= FAIR_SCORE) return { tone: 'warning', label: 'Fair' };
  return { tone: 'danger', label: 'Needs attention' };
}

interface WardHealthCardProps {
  health: WardHealthResponse;
  style?: StyleProp<ViewStyle>;
}

export default function WardHealthCard({ health, style }: WardHealthCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  const score = Math.max(0, Math.min(MAX_SCORE, Math.round(health.score)));
  const { tone, label } = describeScore(score);
  const wardName = health.ward || 'Your ward';

  return (
    <Card elevation="raised" style={style}>
      <View
        style={styles.row}
        accessible
        accessibilityLabel={`Ward health for ${wardName}: ${score} out of 100, ${label}. ${health.open_issues} open, ${health.resolved_issues} resolved.`}
      >
        <ProgressRing progress={score / MAX_SCORE} size={72} strokeWidth={8} color={colors[tone]}>
          <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>{score}</Text>
        </ProgressRing>
        <View style={styles.text}>
          <Text style={[theme.type.caption, theme.fonts.semibold, styles.eyebrow, { color: colors['ink-subtle'] }]}>
            WARD HEALTH
          </Text>
          <Text style={[theme.type.body, theme.fonts.extrabold, { color: colors.ink }]} numberOfLines={1}>
            {label} · {wardName}
          </Text>
          <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors[`${tone}-strong`] }]} numberOfLines={1}>
            {health.open_issues} open · {health.resolved_issues} resolved
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, gap: 2, minWidth: 0 },
  eyebrow: { letterSpacing: 0.5 },
});

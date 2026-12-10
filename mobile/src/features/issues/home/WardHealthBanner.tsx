/**
 * The citizen's ward health score as a ring (the same formula as the public leaderboard),
 * with the open and resolved counts beside it. The score is also written out and named
 * ("Good", "Fair", "Needs attention"), so the colour never carries it alone.
 */

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { WardHealthResponse } from '@civic/api-types';
import type { Tone } from '@civic/ui-tokens';

import { useTheme } from '../../../theme';

const HEALTHY_SCORE = 80;
const FAIR_SCORE = 50;
const RING_SIZE = 64;
const RING_STROKE = 7;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const MAX_SCORE = 100;

function describeScore(score: number): { tone: Tone; label: string } {
  if (score >= HEALTHY_SCORE) return { tone: 'success', label: 'Good' };
  if (score >= FAIR_SCORE) return { tone: 'warning', label: 'Fair' };
  return { tone: 'danger', label: 'Needs attention' };
}

export default function WardHealthBanner({ health }: { health: WardHealthResponse | null }) {
  const theme = useTheme();
  if (!health) return null;
  const score = Math.max(0, Math.min(MAX_SCORE, Math.round(health.score)));
  const { tone, label } = describeScore(score);
  const ringColor = theme.colors[tone];
  const filled = (score / MAX_SCORE) * RING_CIRCUMFERENCE;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
      ]}
      accessible
      accessibilityLabel={`Ward health for ${health.ward || 'your ward'}: ${score} out of 100, ${label}. ${health.open_issues} open, ${health.resolved_issues} resolved.`}
    >
      <View style={styles.ring}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={theme.colors['neutral-soft']}
            strokeWidth={RING_STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={ringColor}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${RING_CIRCUMFERENCE}`}
            fill="none"
            // Starts at twelve o'clock.
            transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        </Svg>
        <Text style={[theme.type.heading, styles.score, { color: theme.colors.ink }]}>{score}</Text>
      </View>
      <View style={styles.text}>
        <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>Ward health</Text>
        <Text style={[theme.type.heading, { color: theme.colors.ink }]} numberOfLines={1}>
          {health.ward || 'Your ward'}
        </Text>
        <Text style={[theme.type.caption, { color: theme.colors[`${tone}-strong`] }]}>
          {label} · {health.open_issues} open · {health.resolved_issues} resolved
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ring: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  score: { position: 'absolute' },
  text: { flex: 1, gap: 2 },
});

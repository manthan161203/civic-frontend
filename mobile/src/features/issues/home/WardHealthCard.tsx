/**
 * The citizen's ward health score as a ring (the same formula as the public leaderboard), on a
 * raised card that overlaps the home header, with the open and resolved counts beside it. The
 * score is also written out and named ("Good", "Fair", "Needs attention"), so the colour never
 * carries it alone. The backend weighs open reports by whether they are past their deadline
 * (`handling_score`), so a fresh report no longer turns a ward red; the overdue count is shown
 * when there is one, since that is what pulls the score down. Nothing else is shown: the API
 * gives no rank or trend, so none is invented.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { WardHealthResponse } from '@civic/api-types';
import type { Tone } from '@civic/ui-tokens';

import { useT, type Translate } from '@/i18n';

import Card from '../../../components/ui/Card';
import ProgressRing from '../../../components/ui/ProgressRing';
import { useTheme } from '../../../theme';

const HEALTHY_SCORE = 80;
const FAIR_SCORE = 50;
const MAX_SCORE = 100;
const NAME_LINES = 2;

/** `3 open (1 overdue) · 5 resolved`. */
function buildCountsLine(health: WardHealthResponse, t: Translate): string {
  const counts = { open: health.open_issues, overdue: health.open_overdue_issues, resolved: health.resolved_issues };
  return health.open_overdue_issues > 0 ? t('issue.wardHealth.countsWithOverdue', counts) : t('issue.wardHealth.counts', counts);
}

function describeScore(score: number, t: Translate): { tone: Tone; label: string } {
  if (score >= HEALTHY_SCORE) return { tone: 'success', label: t('issue.wardHealth.good') };
  if (score >= FAIR_SCORE) return { tone: 'warning', label: t('issue.wardHealth.fair') };
  return { tone: 'danger', label: t('issue.wardHealth.needsAttention') };
}

interface WardHealthCardProps {
  health: WardHealthResponse;
  style?: StyleProp<ViewStyle>;
}

export default function WardHealthCard({ health, style }: WardHealthCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  const t = useT();
  const score = Math.max(0, Math.min(MAX_SCORE, Math.round(health.score)));
  const { tone, label } = describeScore(score, t);
  const wardName = health.ward || t('issue.wardHealth.yourWard');
  const countsLine = buildCountsLine(health, t);

  return (
    <Card elevation="raised" style={style}>
      <View
        style={styles.row}
        accessible
        accessibilityLabel={t('issue.wardHealth.a11y', { ward: wardName, score, max: MAX_SCORE, label, counts: countsLine })}
      >
        <ProgressRing progress={score / MAX_SCORE} size={72} strokeWidth={8} color={colors[tone]}>
          <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>{score}</Text>
        </ProgressRing>
        <View style={styles.text}>
          <Text style={[theme.type.caption, theme.fonts.semibold, styles.eyebrow, { color: colors['ink-subtle'] }]}>
            {t('issue.wardHealth.eyebrow')}
          </Text>
          <Text style={[theme.type.body, theme.fonts.extrabold, { color: colors.ink }]} numberOfLines={NAME_LINES}>
            {t('issue.wardHealth.title', { label, ward: wardName })}
          </Text>
          <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors[`${tone}-strong`] }]} numberOfLines={NAME_LINES}>
            {countsLine}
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

/**
 * The 4-step track every issue card carries: Reported → Assigned → In progress → Resolved
 * (docs/DESIGN-SYSTEM.md, section 1). Done steps fill along the brand gradient; the rest stay
 * grey. With `hasLabels` the step names sit under the bars. The step is also read out in words.
 */

import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../theme';

export const ISSUE_TRACK_STEPS = ['Reported', 'Assigned', 'In progress', 'Resolved'] as const;

/** How many of the four steps an issue in ``status`` has reached (1 to 4). */
export function getIssueTrackStep(status: string | null | undefined): number {
  switch (status) {
    case 'assigned':
      return 2;
    case 'in_progress':
      return 3;
    case 'resolved':
    case 'closed':
      return 4;
    default:
      return 1;
  }
}

interface IssueTrackProps {
  status: string | null | undefined;
  hasLabels?: boolean;
}

export default function IssueTrack({ status, hasLabels = false }: IssueTrackProps) {
  const theme = useTheme();
  const reached = getIssueTrackStep(status);
  const [first, second, ...others] = theme.brandGradient;
  const last = others[others.length - 1] ?? second;
  const filledColours = [first, second, last, last];
  return (
    <View
      accessible
      accessibilityLabel={`Progress: step ${reached} of 4, ${ISSUE_TRACK_STEPS[reached - 1]}`}
      style={styles.wrap}
    >
      <View style={styles.bars}>
        {ISSUE_TRACK_STEPS.map((step, index) => (
          <View
            key={step}
            style={[
              styles.bar,
              { borderRadius: theme.radius.full, backgroundColor: index < reached ? filledColours[index] : theme.colors.border },
            ]}
          />
        ))}
      </View>
      {hasLabels ? (
        <View style={styles.bars}>
          {ISSUE_TRACK_STEPS.map((step, index) => (
            <Text
              key={step}
              style={[
                theme.type.caption,
                styles.label,
                index < reached ? theme.fonts.semibold : null,
                { color: index < reached ? theme.colors.ink : theme.colors['ink-subtle'] },
              ]}
              numberOfLines={1}
            >
              {step}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  bars: { flexDirection: 'row', gap: 3 },
  bar: { flex: 1, height: 4 },
  label: { flex: 1 },
});

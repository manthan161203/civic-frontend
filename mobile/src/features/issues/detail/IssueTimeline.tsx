/**
 * The issue's progress as a vertical track: Reported → Assigned → In progress → Resolved, the
 * same four steps as the issue card (components/ui/IssueTrack). A step that is done is filled
 * along the brand gradient and carries its time from the server's timeline; the current step is
 * a ring; the rest are grey. Events outside the four steps (escalated, blocked, unblocked)
 * follow, newest first, with their own labels, which carry details such as why work is blocked.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueTimelineEvent } from '@civic/api-types';
import { formatDateTime } from '@civic/domain';

import { useLocaleTag, useT } from '@/i18n';

import Icon, { type IconName } from '../../../components/ui/Icon';
import { getIssueTrackStep, ISSUE_TRACK_STEPS } from '../../../components/ui/IssueTrack';
import { useTheme } from '../../../theme';

/** The timeline event that marks each of the four steps, in order. */
const STEP_EVENTS = ['reported', 'assigned', 'in_progress', 'resolved'] as const;
const DOT_SIZE = 22;
/** The short name of each step, read out with the step count. */
const STEP_NAME_KEYS = [
  'issue.timeline.stepReported',
  'issue.timeline.stepAssigned',
  'issue.timeline.stepInProgress',
  'issue.timeline.stepResolved',
] as const;

/** The icon for each event outside the four steps; anything else gets the warning sign. */
const OTHER_EVENT_ICONS: Readonly<Record<string, IconName>> = {
  blocked: 'ban',
  unblocked: 'play',
  escalated: 'alert-triangle',
};
const CONNECTOR_HEIGHT = 26;

/** An event without a time sorts last. */
function timeOf(event: IssueTimelineEvent): number {
  return event.at ? Date.parse(event.at) : 0;
}

interface IssueTimelineProps {
  status: string;
  events: IssueTimelineEvent[];
  /** Who has it, for the Assigned step ("Assigned to Ravi M."). */
  workerName?: string | null;
}

export default function IssueTimeline({ status, events, workerName }: IssueTimelineProps) {
  const theme = useTheme();
  const { colors } = theme;
  const t = useT();
  const localeTag = useLocaleTag();
  const reached = getIssueTrackStep(status);
  const isFinished = reached === ISSUE_TRACK_STEPS.length;
  const [first, second, ...others] = theme.brandGradient;
  const last = others[others.length - 1] ?? second;
  const stepColours = [first, second, last, last];

  const stepLabels = [
    t('issue.timeline.reported'),
    workerName ? t('issue.timeline.assignedTo', { name: workerName }) : t('issue.timeline.assigned'),
    t('issue.timeline.inProgress'),
    status === 'closed' ? t('issue.timeline.resolvedClosed') : t('issue.timeline.resolved'),
  ];
  const otherEvents = events
    .filter((event) => !(STEP_EVENTS as readonly string[]).includes(event.event))
    .sort((earlier, later) => timeOf(later) - timeOf(earlier));

  return (
    <View>
      <View
        accessibilityRole="list"
        accessibilityLabel={t('issue.timeline.progressA11y', {
          step: reached,
          total: STEP_EVENTS.length,
          name: t(STEP_NAME_KEYS[reached - 1]),
        })}
      >
        {STEP_EVENTS.map((eventName, index) => {
          // Reporting is instant and the last step ends the track, so neither is ever "current".
          const isLatest = index === reached - 1;
          const isDone = index < reached - 1 || (isLatest && (isFinished || index === 0));
          const isCurrent = isLatest && !isDone;
          const isLast = index === STEP_EVENTS.length - 1;
          const event = events.find((candidate) => candidate.event === eventName);
          const colour = stepColours[index];
          const timeLabel = event?.at ? formatDateTime(event.at, localeTag) : null;
          return (
            <View key={eventName} style={styles.step} accessible accessibilityRole="text">
              <View style={styles.rail}>
                <View
                  style={[
                    styles.dot,
                    isDone
                      ? { backgroundColor: colour }
                      : isCurrent
                        ? { backgroundColor: colors.surface, borderWidth: 3, borderColor: colour }
                        : { backgroundColor: colors.border },
                  ]}
                >
                  {isDone ? <Icon name="check" size={13} color={colors['on-primary']} strokeWidth={3} /> : null}
                </View>
                {!isLast ? (
                  <View
                    style={[styles.connector, { backgroundColor: index < reached - 1 ? stepColours[index + 1] : colors.border }]}
                  />
                ) : null}
              </View>
              <View style={styles.text}>
                <Text
                  style={[
                    theme.type.label,
                    isCurrent ? theme.fonts.bold : null,
                    { color: isDone ? colors.ink : isCurrent ? colors.primary : colors['ink-subtle'] },
                  ]}
                >
                  {stepLabels[index]}
                </Text>
                {(isDone || isCurrent) && timeLabel ? (
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{timeLabel}</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {otherEvents.length > 0 ? (
        <View style={[styles.others, { borderTopColor: colors.divider }]} accessibilityRole="list" accessibilityLabel={t('issue.timeline.otherUpdates')}>
          {otherEvents.map((event, index) => (
            <View key={`${event.event}-${event.at}-${index}`} style={styles.other} accessible accessibilityRole="text">
              <Icon name={OTHER_EVENT_ICONS[event.event] ?? 'alert-triangle'} size={16} color={colors['ink-muted']} />
              <View style={styles.text}>
                <Text style={[theme.type.label, { color: colors.ink }]}>{event.label || event.event.replace(/_/g, ' ')}</Text>
                <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{formatDateTime(event.at, localeTag)}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: DOT_SIZE },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  connector: { width: 2, flexGrow: 1, minHeight: CONNECTOR_HEIGHT, marginVertical: 2 },
  text: { flex: 1, paddingBottom: 12, gap: 1 },
  others: { marginTop: 4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 10 },
  other: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
});

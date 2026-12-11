/**
 * Where the issue stands: who has it, any escalation or block, and the four steps with what
 * happened so far (principle 2: status is always visible). The status chip itself is at the top
 * of the screen (IssueHeader).
 */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueResponse, IssueTimelineEvent } from '@civic/api-types';
import { formatDateTime } from '@civic/domain';

import Icon from '../../../components/ui/Icon';
import Pill from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';
import IssueTimeline from './IssueTimeline';

const FINISHED_STATUSES = ['resolved', 'closed'];

function describeOwner(issue: IssueResponse): string {
  const worker = issue.assigned_worker_name;
  if (FINISHED_STATUSES.includes(issue.status)) {
    // When it was fixed is `resolved_at`, never the time it was reported.
    const fixed = worker ? `Fixed by ${worker}` : 'Fixed';
    return issue.resolved_at ? `${fixed} · ${formatDateTime(issue.resolved_at, 'en-IN')}` : fixed;
  }
  if (worker) return issue.status === 'in_progress' ? `${worker} is working on it` : `Assigned to ${worker}`;
  return 'Waiting for a worker';
}

interface IssueStatusCardProps {
  issue: IssueResponse;
  timeline: IssueTimelineEvent[];
}

export default function IssueStatusCard({ issue, timeline }: IssueStatusCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  const hasFlags = issue.is_escalated || issue.is_blocked;
  return (
    <DetailSection title="Progress">
      <View style={styles.owner}>
        <Icon name="user-circle" size={18} color={colors['ink-muted']} />
        <Text style={[theme.type.body, theme.fonts.medium, styles.flex, { color: colors.ink }]}>{describeOwner(issue)}</Text>
      </View>
      {hasFlags ? (
        <View style={styles.pills}>
          {issue.is_escalated && (
            <Pill
              label={issue.escalation_level > 0 ? `Escalated, level ${issue.escalation_level}` : 'Escalated'}
              tone="accent"
            />
          )}
          {issue.is_blocked && <Pill label="Work blocked" tone="danger" />}
        </View>
      ) : null}
      {issue.is_blocked && issue.blocked_reason ? (
        <Text style={[theme.type.caption, styles.blocked, { color: colors.danger }]}>Blocked: {issue.blocked_reason}</Text>
      ) : null}
      <IssueTimeline status={issue.status} events={timeline} workerName={issue.assigned_worker_name} />
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  owner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  flex: { flex: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  blocked: { marginBottom: 12 },
});

/**
 * Where the issue stands, at the top of the screen: its status, who has it, the five steps,
 * and what happened so far (Civic Clear principle 2: status is always visible).
 */

import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueResponse, IssueTimelineEvent } from '@civic/api-types';

import Pill, { StatusPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';
import IssueProgress from './IssueProgress';
import IssueTimeline from './IssueTimeline';

const FINISHED_STATUSES = ['resolved', 'closed'];

function describeOwner(issue: IssueResponse): string {
  const worker = issue.assigned_worker_name;
  if (FINISHED_STATUSES.includes(issue.status)) return worker ? `Fixed by ${worker}` : 'Fixed';
  if (worker) return issue.status === 'in_progress' ? `${worker} is working on it` : `Assigned to ${worker}`;
  return 'Waiting for a worker';
}

interface IssueStatusCardProps {
  issue: IssueResponse;
  timeline: IssueTimelineEvent[];
}

export default function IssueStatusCard({ issue, timeline }: IssueStatusCardProps) {
  const theme = useTheme();
  return (
    <DetailSection>
      <View style={[styles.pills, { gap: theme.space[2] }]}>
        <StatusPill status={issue.status} />
        {issue.is_escalated && (
          <Pill
            label={issue.escalation_level > 0 ? `Escalated, level ${issue.escalation_level}` : 'Escalated'}
            tone="accent"
          />
        )}
        {issue.is_blocked && <Pill label="Work blocked" tone="danger" />}
      </View>
      <View style={[styles.owner, { gap: theme.space[2] }]}>
        <Ionicons name="person-circle-outline" size={20} color={theme.colors['ink-muted']} />
        <Text style={[theme.type.body, { color: theme.colors.ink }]}>{describeOwner(issue)}</Text>
      </View>
      {issue.is_blocked && issue.blocked_reason && (
        <Text style={[theme.type.caption, { color: theme.colors.danger }]}>Blocked: {issue.blocked_reason}</Text>
      )}
      <IssueProgress status={issue.status} />
      <IssueTimeline events={timeline} />
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  owner: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
});

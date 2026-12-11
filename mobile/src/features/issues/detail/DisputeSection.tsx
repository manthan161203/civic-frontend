/**
 * The newest dispute on the issue and what an official decided: its status, the official's note
 * and when they decided. The backend sends `latest_dispute` only to the citizen who filed it and
 * to staff; everyone else gets null and sees nothing here.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueLatestDispute } from '@civic/api-types';
import { formatDateTime } from '@civic/domain';
import type { Tone } from '@civic/ui-tokens';

import Pill from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';

/** Each backend `DisputeStatus` as a label, a tone and one line on what it means for the citizen. */
const DISPUTE_STATUSES: Readonly<Record<string, { label: string; tone: Tone; meaning: string }>> = {
  open: { label: 'Open', tone: 'info', meaning: 'Waiting for an official to look at it.' },
  under_review: { label: 'Under review', tone: 'warning', meaning: 'An official is looking at it.' },
  accepted: { label: 'Accepted', tone: 'success', meaning: 'The official agreed the fix was not done.' },
  rejected: { label: 'Rejected', tone: 'danger', meaning: 'The official found the fix was done.' },
};

interface DisputeSectionProps {
  dispute: IssueLatestDispute;
  /** The reader filed it (a citizen), rather than staff looking at it. */
  isOwnDispute: boolean;
}

export default function DisputeSection({ dispute, isOwnDispute }: DisputeSectionProps) {
  const theme = useTheme();
  const { colors } = theme;
  const status = DISPUTE_STATUSES[dispute.status] ?? {
    label: dispute.status.replace(/_/g, ' '),
    tone: 'neutral' as Tone,
    meaning: '',
  };

  return (
    <DetailSection title={isOwnDispute ? 'Your dispute' : 'Latest dispute'}>
      <View style={styles.statusRow}>
        <Pill label={status.label} tone={status.tone} accessibilityLabel={`Dispute status: ${status.label}`} />
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
          Filed {formatDateTime(dispute.created_at, 'en-IN')}
        </Text>
      </View>
      {status.meaning ? (
        <Text style={[theme.type.body, styles.line, { color: colors['ink-muted'] }]}>{status.meaning}</Text>
      ) : null}
      {dispute.admin_notes ? (
        <View style={[styles.note, { backgroundColor: colors['surface-alt'], borderRadius: theme.radius.sm }]}>
          <Text style={[theme.type.label, theme.fonts.semibold, { color: colors['ink-muted'] }]}>Note from the official</Text>
          <Text style={[theme.type.body, { color: colors.ink }]}>{dispute.admin_notes}</Text>
        </View>
      ) : null}
      {dispute.reviewed_at ? (
        <Text style={[theme.type.caption, styles.line, { color: colors['ink-subtle'] }]}>
          Decided {formatDateTime(dispute.reviewed_at, 'en-IN')}
        </Text>
      ) : null}
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  line: { marginTop: 8 },
  note: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
});

/**
 * The newest dispute on the issue and what an official decided: its status, the official's note
 * and when they decided. The backend sends `latest_dispute` only to the citizen who filed it and
 * to staff; everyone else gets null and sees nothing here.
 */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueLatestDispute } from '@civic/api-types';
import { formatDateTime } from '@civic/domain';
import type { Tone } from '@civic/ui-tokens';

import { useLocaleTag, useT } from '@/i18n';

import Pill from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';

/** Each backend `DisputeStatus` as a label, a tone and one line on what it means for the citizen. */
const DISPUTE_STATUSES: Readonly<Record<string, { labelKey: string; tone: Tone; meaningKey: string }>> = {
  open: { labelKey: 'issue.disputeStatus.openLabel', tone: 'info', meaningKey: 'issue.disputeStatus.openMeaning' },
  under_review: {
    labelKey: 'issue.disputeStatus.underReviewLabel',
    tone: 'warning',
    meaningKey: 'issue.disputeStatus.underReviewMeaning',
  },
  accepted: {
    labelKey: 'issue.disputeStatus.acceptedLabel',
    tone: 'success',
    meaningKey: 'issue.disputeStatus.acceptedMeaning',
  },
  rejected: {
    labelKey: 'issue.disputeStatus.rejectedLabel',
    tone: 'danger',
    meaningKey: 'issue.disputeStatus.rejectedMeaning',
  },
};

interface DisputeSectionProps {
  dispute: IssueLatestDispute;
  /** The reader filed it (a citizen), rather than staff looking at it. */
  isOwnDispute: boolean;
}

export default function DisputeSection({ dispute, isOwnDispute }: DisputeSectionProps) {
  const theme = useTheme();
  const { colors } = theme;
  const t = useT();
  const localeTag = useLocaleTag();
  const knownStatus = DISPUTE_STATUSES[dispute.status];
  // A status this build does not know yet shows as the server named it.
  const status = knownStatus
    ? { label: t(knownStatus.labelKey), tone: knownStatus.tone, meaning: t(knownStatus.meaningKey) }
    : { label: dispute.status.replace(/_/g, ' '), tone: 'neutral' as Tone, meaning: '' };

  return (
    <DetailSection title={isOwnDispute ? t('issue.disputeStatus.titleOwn') : t('issue.disputeStatus.titleLatest')}>
      <View style={styles.statusRow}>
        <Pill label={status.label} tone={status.tone} accessibilityLabel={t('issue.disputeStatus.statusA11y', { status: status.label })} />
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
          {t('issue.disputeStatus.filedAt', { time: formatDateTime(dispute.created_at, localeTag) })}
        </Text>
      </View>
      {status.meaning ? (
        <Text style={[theme.type.body, styles.line, { color: colors['ink-muted'] }]}>{status.meaning}</Text>
      ) : null}
      {dispute.admin_notes ? (
        <View style={[styles.note, { backgroundColor: colors['surface-alt'], borderRadius: theme.radius.sm }]}>
          <Text style={[theme.type.label, theme.fonts.semibold, { color: colors['ink-muted'] }]}>
            {t('issue.disputeStatus.officialNote')}
          </Text>
          <Text style={[theme.type.body, { color: colors.ink }]}>{dispute.admin_notes}</Text>
        </View>
      ) : null}
      {dispute.reviewed_at ? (
        <Text style={[theme.type.caption, styles.line, { color: colors['ink-subtle'] }]}>
          {t('issue.disputeStatus.decidedAt', { time: formatDateTime(dispute.reviewed_at, localeTag) })}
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

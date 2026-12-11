/**
 * What was reported, at the top of the sheet: the status and priority chips with the
 * reference, the description as the title, the place, the type and when it was reported,
 * and the AI results. The photos are the screen's hero (app/issue/[id].tsx).
 */

import { StyleSheet, Text, View } from 'react-native';
import { getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { AIClassificationWidget, AIResolutionWidget } from '../../../components/AIInsightWidgets';
import Icon from '../../../components/ui/Icon';
import Pill, { PriorityPill, StatusPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import { useLanguage, useT } from '@/i18n';

/** The same short reference the report confirmation gives (ReportConfirmation.tsx). */
const REFERENCE_LENGTH = 8;

export function buildIssueReference(issueId: string): string {
  return issueId.slice(0, REFERENCE_LENGTH).toUpperCase();
}

interface IssueHeaderProps {
  issue: IssueResponse;
  /** A worker or an admin: sees the AI's full verdict on the after-photo. */
  isStaff: boolean;
  isReporter: boolean;
}

export default function IssueHeader({ issue, isStaff, isReporter }: IssueHeaderProps) {
  const language = useLanguage();
  const t = useT();
  const theme = useTheme();
  const { colors } = theme;
  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language);
  const reference = buildIssueReference(issue.id);
  const place = [issue.address, issue.ward].filter(Boolean).join(' · ');

  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        <StatusPill status={issue.status} />
        {issue.priority ? <PriorityPill priority={issue.priority} /> : null}
        <Pill label={typeLabel} tone="primary" accessibilityLabel={t('issue.header.typeA11y', { type: typeLabel })} />
        <Text
          style={[theme.type.caption, styles.reference, { color: colors['ink-subtle'] }]}
          accessibilityLabel={t('issue.header.referenceA11y', { reference: reference.split('').join(' ') })}
        >
          #{reference}
        </Text>
      </View>
      <Text style={[theme.type.title, theme.fonts.extrabold, styles.title, { color: colors.ink }]} accessibilityRole="header">
        {issue.description || typeLabel}
      </Text>
      {place ? (
        <View style={styles.place}>
          <Icon name="pin" size={16} color={colors['ink-subtle']} />
          <Text style={[theme.type.body, styles.flex, { color: colors['ink-subtle'] }]}>{place}</Text>
        </View>
      ) : null}
      {/* Both widgets render nothing when the issue has no AI results. */}
      <AIClassificationWidget issue={issue} />
      <AIResolutionWidget issue={issue} isStaff={isStaff} isReporter={isReporter} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  reference: { marginLeft: 'auto', letterSpacing: 0.5 },
  title: { letterSpacing: -0.5, marginTop: 4 },
  place: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  flex: { flex: 1 },
});

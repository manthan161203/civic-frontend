/**
 * Similar open issues within 300 m of the new report. Following one (an upvote) adds weight
 * to it instead of filing a duplicate; "Report it anyway" files the new one.
 */

import { StyleSheet, Text, View } from 'react-native';
import { getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import IconTile from '../../../components/ui/IconTile';
import { StatusPill } from '../../../components/ui/Pill';
import Sheet from '../../../components/ui/Sheet';
import { useTheme } from '../../../theme';
import { useLanguage, useT } from '@/i18n';

const SHOWN_DUPLICATES = 5;

interface DuplicateSheetProps {
  duplicates: IssueResponse[];
  typeLabel: string;
  onOpen: (issue: IssueResponse) => void;
  onReportAnyway: () => void;
  onCancel: () => void;
}

export default function DuplicateSheet({ duplicates, typeLabel, onOpen, onReportAnyway, onCancel }: DuplicateSheetProps) {
  const language = useLanguage();
  const t = useT();
  const theme = useTheme();
  const { colors } = theme;
  const count = duplicates.length;
  return (
    <Sheet
      isVisible={count > 0}
      onClose={onCancel}
      title={t('issue.duplicates.title')}
      footer={
        <View style={styles.actions}>
          <Button variant="secondary" onPress={onReportAnyway}>
            {t('issue.duplicates.reportAnyway')}
          </Button>
          <Button variant="ghost" onPress={onCancel}>
            {t('common.actions.cancel')}
          </Button>
        </View>
      }
    >
      <View style={[styles.hint, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.md }]}>
        <IconTile icon="users" tone="primary" size={36} />
        <Text style={[theme.type.caption, styles.flex, { color: colors['primary-strong'] }]}>
          <Text style={theme.fonts.bold}>
            {t('issue.duplicates.alreadyOpen', { count, type: typeLabel.toLowerCase() })}
          </Text>{' '}
          {t('issue.duplicates.followHint')}
        </Text>
      </View>
      {duplicates.slice(0, SHOWN_DUPLICATES).map((issue) => (
        <Card
          key={issue.id}
          padding={14}
          onPress={() => onOpen(issue)}
          accessibilityLabel={t('issue.duplicates.itemA11y', {
            type: issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language),
            description: issue.description ?? '',
          })}
          accessibilityHint={t('issue.duplicates.followA11yHint')}
        >
          <View style={styles.itemRow}>
            <Text style={[theme.type.label, theme.fonts.bold, styles.flex, { color: colors.ink }]}>
              {issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language)}
            </Text>
            <StatusPill status={issue.status} />
          </View>
          <Text style={[theme.type.body, styles.description, { color: colors['ink-muted'] }]} numberOfLines={2}>
            {issue.description}
          </Text>
          <Text style={[theme.type.label, theme.fonts.bold, { color: colors.primary }]}>{t('issue.duplicates.follow')}</Text>
        </Card>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  flex: { flex: 1 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  description: { marginVertical: 6 },
  actions: { gap: 4 },
});

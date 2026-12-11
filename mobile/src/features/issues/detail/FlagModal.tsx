/** Report an issue, or one of its comments, as spam, a duplicate, inappropriate or false. */

import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { FlagReason } from '@civic/api-types';
import { useT } from '@/i18n';

import ActionSheet, { Choice, useSheetStyles } from './ActionSheet';
import type { FlagTarget } from './useIssueDetail';

const FLAG_REASONS: readonly FlagReason[] = ['spam', 'duplicate', 'inappropriate', 'false_report', 'other'];
const FLAG_REASON_LABEL_KEYS: Record<FlagReason, string> = {
  spam: 'issue.flag.reasonSpam',
  duplicate: 'issue.flag.reasonDuplicate',
  inappropriate: 'issue.flag.reasonInappropriate',
  false_report: 'issue.flag.reasonFalseReport',
  other: 'issue.flag.reasonOther',
};
const MAX_DETAILS_LENGTH = 1000;

interface FlagModalProps {
  /** What is being reported; the sheet is hidden while this is null. */
  target: FlagTarget | null;
  onClose: () => void;
  /** Resolves true when the report was recorded (or had been already). */
  onSubmit: (target: FlagTarget, reason: FlagReason, details: string) => Promise<boolean>;
}

export default function FlagModal({ target, onClose, onSubmit }: FlagModalProps) {
  const sheetStyles = useSheetStyles();
  const t = useT();
  const [reason, setReason] = useState<FlagReason>('spam');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isComment = target?.kind === 'comment';

  const submit = async () => {
    if (!target) return;
    setIsSubmitting(true);
    const isRecorded = await onSubmit(target, reason, details.trim());
    setIsSubmitting(false);
    if (!isRecorded) return;
    setReason('spam');
    setDetails('');
    onClose();
  };

  return (
    <ActionSheet
      submitTone="danger"
      title={isComment ? t('issue.flag.titleComment') : t('issue.flag.titleIssue')}
      isVisible={target !== null}
      isSubmitting={isSubmitting}
      submitLabel={t('issue.flag.submit')}
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>
        {isComment ? t('issue.flag.reasonQuestionComment') : t('issue.flag.reasonQuestionIssue')}
      </Text>
      <View style={sheetStyles.choices} accessibilityRole="radiogroup">
        {FLAG_REASONS.map((option) => (
          <Choice key={option} label={t(FLAG_REASON_LABEL_KEYS[option])} isSelected={reason === option} onPress={() => setReason(option)} />
        ))}
      </View>
      <Text style={sheetStyles.label}>{t('issue.flag.detailsLabel')}</Text>
      <TextInput
        style={sheetStyles.textArea}
        value={details}
        onChangeText={setDetails}
        placeholder={t('issue.flag.detailsPlaceholder')}
        accessibilityLabel={t('issue.flag.detailsA11y')}
        maxLength={MAX_DETAILS_LENGTH}
        multiline
        numberOfLines={3}
      />
    </ActionSheet>
  );
}

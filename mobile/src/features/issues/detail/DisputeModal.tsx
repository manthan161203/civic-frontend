/** The reporter disputes a resolution; the issue is reopened for review. */

import { useState } from 'react';
import { Text, TextInput } from 'react-native';

import { useT } from '@/i18n';

import { haptics } from '../../../lib/haptics';
import ActionSheet, { describeShortfall, FieldError, useSheetStyles } from './ActionSheet';

const MIN_REASON_LENGTH = 10;

interface DisputeModalProps {
  isVisible: boolean;
  onClose: () => void;
  /** Resolves true when the dispute was filed. */
  onSubmit: (reason: string) => Promise<boolean>;
}

export default function DisputeModal({ isVisible, onClose, onSubmit }: DisputeModalProps) {
  const sheetStyles = useSheetStyles();
  const t = useT();
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const shortfall = describeShortfall(reason, MIN_REASON_LENGTH);
    if (shortfall) {
      setError(shortfall);
      haptics.error();
      return;
    }
    setError('');
    setIsSubmitting(true);
    const isFiled = await onSubmit(reason.trim());
    setIsSubmitting(false);
    if (!isFiled) return;
    setReason('');
    onClose();
  };

  return (
    <ActionSheet
      title={t('issue.dispute.title')}
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel={t('issue.dispute.submit')}
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.hint}>{t('issue.dispute.hint')}</Text>
      <TextInput
        style={[sheetStyles.textArea, error ? sheetStyles.textAreaInvalid : null]}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          if (error) setError('');
        }}
        placeholder={t('issue.dispute.placeholder', { count: MIN_REASON_LENGTH })}
        multiline
        numberOfLines={4}
      />
      <FieldError message={error} />
    </ActionSheet>
  );
}

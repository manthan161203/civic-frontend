/** A citizen complains about the worker assigned to a resolved issue. */

import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { ComplaintReason, WorkerComplaintCreateRequest } from '@civic/api-types';

import { useT } from '@/i18n';

import { haptics } from '../../../lib/haptics';
import ActionSheet, { Choice, describeShortfall, FieldError, useSheetStyles } from './ActionSheet';

const COMPLAINT_REASONS = [
  { key: 'rude_behavior', labelKey: 'issue.complaint.reasonRude' },
  { key: 'poor_work', labelKey: 'issue.complaint.reasonPoorWork' },
  { key: 'delayed', labelKey: 'issue.complaint.reasonDelayed' },
  { key: 'no_show', labelKey: 'issue.complaint.reasonNoShow' },
  { key: 'other', labelKey: 'issue.complaint.reasonOther' },
] as const;

const DEFAULT_REASON = 'poor_work';
const MIN_DESCRIPTION_LENGTH = 10;

interface ComplaintModalProps {
  isVisible: boolean;
  issueId: string;
  onClose: () => void;
  /** Resolves true when the complaint was filed. */
  onSubmit: (complaint: WorkerComplaintCreateRequest) => Promise<boolean>;
}

export default function ComplaintModal({ isVisible, issueId, onClose, onSubmit }: ComplaintModalProps) {
  const sheetStyles = useSheetStyles();
  const t = useT();
  const [reason, setReason] = useState<string>(DEFAULT_REASON);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const shortfall = describeShortfall(description, MIN_DESCRIPTION_LENGTH);
    if (shortfall) {
      setError(shortfall);
      haptics.error();
      return;
    }
    setError('');
    setIsSubmitting(true);
    // The server takes the worker from the issue, which must be the caller's.
    const isFiled = await onSubmit({
      issue_id: issueId,
      reason: reason as ComplaintReason,
      description: description.trim(),
    });
    setIsSubmitting(false);
    if (!isFiled) return;
    setReason(DEFAULT_REASON);
    setDescription('');
    onClose();
  };

  return (
    <ActionSheet
      submitTone="danger"
      title={t('issue.complaint.title')}
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel={t('issue.complaint.submit')}
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>{t('issue.complaint.reasonLabel')}</Text>
      <View style={sheetStyles.choices}>
        {COMPLAINT_REASONS.map(({ key, labelKey }) => (
          <Choice key={key} label={t(labelKey)} isSelected={reason === key} onPress={() => setReason(key)} />
        ))}
      </View>
      <Text style={sheetStyles.label}>{t('issue.complaint.descriptionLabel')}</Text>
      <TextInput
        style={[sheetStyles.textArea, error ? sheetStyles.textAreaInvalid : null]}
        value={description}
        onChangeText={(text) => {
          setDescription(text);
          if (error) setError('');
        }}
        placeholder={t('issue.complaint.descriptionPlaceholder', { count: MIN_DESCRIPTION_LENGTH })}
        multiline
        numberOfLines={4}
      />
      <FieldError message={error} />
    </ActionSheet>
  );
}

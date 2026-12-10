/** A citizen complains about the worker assigned to a resolved issue. */

import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { ComplaintReason, WorkerComplaintCreateRequest } from '@civic/api-types';

import { haptics } from '../../../lib/haptics';
import ActionSheet, { Choice, describeShortfall, FieldError, useSheetStyles } from './ActionSheet';

const COMPLAINT_REASONS = [
  { key: 'rude_behavior', label: 'Rude Behavior' },
  { key: 'poor_work', label: 'Poor Work' },
  { key: 'delayed', label: 'Delayed' },
  { key: 'no_show', label: 'No Show' },
  { key: 'other', label: 'Other' },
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
      title="Report Worker"
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel="Submit Complaint"
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>Reason</Text>
      <View style={sheetStyles.choices}>
        {COMPLAINT_REASONS.map(({ key, label }) => (
          <Choice key={key} label={label} isSelected={reason === key} onPress={() => setReason(key)} />
        ))}
      </View>
      <Text style={sheetStyles.label}>Description</Text>
      <TextInput
        style={[sheetStyles.textArea, error ? sheetStyles.textAreaInvalid : null]}
        value={description}
        onChangeText={(text) => {
          setDescription(text);
          if (error) setError('');
        }}
        placeholder={`Describe the issue with this worker... (min ${MIN_DESCRIPTION_LENGTH} chars)`}
        multiline
        numberOfLines={4}
      />
      <FieldError message={error} />
    </ActionSheet>
  );
}

/** Report an issue as spam, a duplicate, inappropriate or false. */

import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import ActionSheet, { Choice, sheetStyles } from './ActionSheet';
import { humanise } from '@civic/domain';

const FLAG_REASONS = ['spam', 'duplicate', 'inappropriate', 'false_report', 'other'] as const;
type FlagReason = (typeof FLAG_REASONS)[number];

interface FlagModalProps {
  isVisible: boolean;
  onClose: () => void;
  /** Resolves true when the flag was recorded. */
  onSubmit: (reason: FlagReason, details: string) => Promise<boolean>;
}

export default function FlagModal({ isVisible, onClose, onSubmit }: FlagModalProps) {
  const [reason, setReason] = useState<FlagReason>('spam');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setIsSubmitting(true);
    const isRecorded = await onSubmit(reason, details.trim());
    setIsSubmitting(false);
    if (!isRecorded) return;
    setReason('spam');
    setDetails('');
    onClose();
  };

  return (
    <ActionSheet
      title="Report Issue"
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel="Submit Report"
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>Reason</Text>
      <View style={sheetStyles.choices}>
        {FLAG_REASONS.map((option) => (
          <Choice
            key={option}
            label={humanise(option)}
            isSelected={reason === option}
            onPress={() => setReason(option)}
          />
        ))}
      </View>
      <Text style={sheetStyles.label}>Additional Details (optional)</Text>
      <TextInput
        style={sheetStyles.textArea}
        value={details}
        onChangeText={setDetails}
        placeholder="Describe the issue..."
        multiline
        numberOfLines={3}
      />
    </ActionSheet>
  );
}

/** The satisfaction survey a reporter answers once their issue is resolved. */

import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { SurveyCreateRequest } from '@civic/api-types';

import ActionSheet, { Choice, useSheetStyles } from './ActionSheet';

/** Labels for `speed_rating` 1, 2 and 3. */
export const SPEED_LABELS = ['Too Slow', 'Acceptable', 'Fast'] as const;

interface SurveyModalProps {
  isVisible: boolean;
  onClose: () => void;
  /** Resolves true when the survey was saved. */
  onSubmit: (survey: SurveyCreateRequest) => Promise<boolean>;
}

export default function SurveyModal({ isVisible, onClose, onSubmit }: SurveyModalProps) {
  const sheetStyles = useSheetStyles();
  const [isFullyResolved, setIsFullyResolved] = useState(true);
  const [speedRating, setSpeedRating] = useState(2);
  const [wouldReportAgain, setWouldReportAgain] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setIsSubmitting(true);
    const isSaved = await onSubmit({
      fully_resolved: isFullyResolved,
      speed_rating: speedRating,
      would_report_again: wouldReportAgain,
      feedback: feedback.trim() || undefined,
    });
    setIsSubmitting(false);
    if (isSaved) onClose();
  };

  return (
    <ActionSheet
      title="Satisfaction Survey"
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel="Submit Survey"
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>Was the issue fully resolved?</Text>
      <View style={styles.row}>
        <Choice label="Yes" isSelected={isFullyResolved} onPress={() => setIsFullyResolved(true)} />
        <Choice label="No" isSelected={!isFullyResolved} onPress={() => setIsFullyResolved(false)} />
      </View>

      <Text style={sheetStyles.label}>Resolution Speed</Text>
      <View style={styles.row}>
        {SPEED_LABELS.map((label, index) => (
          <Choice
            key={label}
            label={label}
            isWide
            isSelected={speedRating === index + 1}
            onPress={() => setSpeedRating(index + 1)}
          />
        ))}
      </View>

      <Text style={sheetStyles.label}>Would you report issues again?</Text>
      <View style={styles.row}>
        <Choice label="Yes" isSelected={wouldReportAgain} onPress={() => setWouldReportAgain(true)} />
        <Choice label="No" isSelected={!wouldReportAgain} onPress={() => setWouldReportAgain(false)} />
      </View>

      <Text style={sheetStyles.label}>Additional Feedback (optional)</Text>
      <TextInput
        style={sheetStyles.textArea}
        value={feedback}
        onChangeText={setFeedback}
        placeholder="Any additional feedback..."
        multiline
        numberOfLines={3}
      />
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
});

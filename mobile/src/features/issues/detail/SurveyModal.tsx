/**
 * The satisfaction survey a reporter answers once their issue is resolved. Nothing is chosen
 * when it opens, so the answers are the reporter's own and not a default they left in place;
 * Submit waits until the three questions are answered.
 */

import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { SurveyCreateRequest } from '@civic/api-types';

import { useT } from '@/i18n';

import ActionSheet, { Choice, FieldError, useSheetStyles } from './ActionSheet';

/** Label keys for `speed_rating` 1, 2 and 3. */
export const SPEED_LABEL_KEYS = ['issue.survey.speedSlow', 'issue.survey.speedAcceptable', 'issue.survey.speedFast'] as const;

interface SurveyModalProps {
  isVisible: boolean;
  onClose: () => void;
  /** Resolves true when the survey was saved. */
  onSubmit: (survey: SurveyCreateRequest) => Promise<boolean>;
}

export default function SurveyModal({ isVisible, onClose, onSubmit }: SurveyModalProps) {
  const sheetStyles = useSheetStyles();
  const t = useT();
  const [isFullyResolved, setIsFullyResolved] = useState<boolean | null>(null);
  const [speedRating, setSpeedRating] = useState<number | null>(null);
  const [wouldReportAgain, setWouldReportAgain] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

  const isAnswered = isFullyResolved !== null && speedRating !== null && wouldReportAgain !== null;

  const submit = async () => {
    if (isFullyResolved === null || speedRating === null || wouldReportAgain === null) {
      setHasTriedSubmit(true);
      return;
    }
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
      title={t('issue.survey.title')}
      isVisible={isVisible}
      isSubmitting={isSubmitting}
      submitLabel={t('issue.survey.submit')}
      onClose={onClose}
      onSubmit={submit}
    >
      <Text style={sheetStyles.label}>{t('issue.survey.fullyResolved')}</Text>
      <View style={styles.row}>
        <Choice label={t('common.words.yes')} isSelected={isFullyResolved === true} onPress={() => setIsFullyResolved(true)} />
        <Choice label={t('common.words.no')} isSelected={isFullyResolved === false} onPress={() => setIsFullyResolved(false)} />
      </View>

      <Text style={sheetStyles.label}>{t('issue.survey.speed')}</Text>
      <View style={styles.row}>
        {SPEED_LABEL_KEYS.map((labelKey, index) => (
          <Choice
            key={labelKey}
            label={t(labelKey)}
            isWide
            isSelected={speedRating === index + 1}
            onPress={() => setSpeedRating(index + 1)}
          />
        ))}
      </View>

      <Text style={sheetStyles.label}>{t('issue.survey.reportAgain')}</Text>
      <View style={styles.row}>
        <Choice label={t('common.words.yes')} isSelected={wouldReportAgain === true} onPress={() => setWouldReportAgain(true)} />
        <Choice label={t('common.words.no')} isSelected={wouldReportAgain === false} onPress={() => setWouldReportAgain(false)} />
      </View>

      <Text style={sheetStyles.label}>{t('issue.survey.feedback')}</Text>
      <TextInput
        style={sheetStyles.textArea}
        value={feedback}
        onChangeText={setFeedback}
        placeholder={t('issue.survey.feedbackPlaceholder')}
        multiline
        numberOfLines={3}
      />
      {hasTriedSubmit && !isAnswered ? <FieldError message={t('issue.survey.unanswered')} /> : null}
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
});

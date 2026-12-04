/**
 * What a citizen can do once an issue is resolved. The reporter may dispute,
 * answer the survey, report the worker and reopen; another citizen may only
 * report the worker.
 */

import type { ComponentProps } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

interface ResolvedActionsProps {
  isReporter: boolean;
  canDispute: boolean;
  canAnswerSurvey: boolean;
  canReportWorker: boolean;
  isReopening: boolean;
  onDispute: () => void;
  onSurvey: () => void;
  onReportWorker: () => void;
  onReopen: () => void;
}

interface ActionButtonProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  tone: { background: string; border: string; text: string };
  onPress: () => void;
  isDisabled?: boolean;
}

const TONES = {
  dispute: { background: '#fef3c7', border: '#f59e0b', text: '#92400e' },
  survey: { background: '#d1fae5', border: '#059669', text: '#065f46' },
  reportWorker: { background: '#fee2e2', border: '#ef4444', text: '#991b1b' },
  reopen: { background: '#dbeafe', border: '#1a56db', text: '#1e40af' },
};

function ActionButton({ icon, label, tone, onPress, isDisabled = false }: ActionButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: tone.background, borderColor: tone.border }, isDisabled && styles.busy]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={16} color={tone.text} />
      <Text style={[styles.label, { color: tone.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function ResolvedActions({
  isReporter,
  canDispute,
  canAnswerSurvey,
  canReportWorker,
  isReopening,
  onDispute,
  onSurvey,
  onReportWorker,
  onReopen,
}: ResolvedActionsProps) {
  if (!isReporter && !canReportWorker) return null;
  return (
    <View style={styles.row}>
      {isReporter && canDispute && (
        <ActionButton icon="alert-circle-outline" label="Dispute" tone={TONES.dispute} onPress={onDispute} />
      )}
      {isReporter && canAnswerSurvey && (
        <ActionButton icon="clipboard-outline" label="Survey" tone={TONES.survey} onPress={onSurvey} />
      )}
      {canReportWorker && (
        <ActionButton icon="person-remove-outline" label="Report Worker" tone={TONES.reportWorker} onPress={onReportWorker} />
      )}
      {isReporter && (
        <ActionButton
          icon="refresh-outline"
          label={isReopening ? 'Reopening…' : 'Reopen'}
          tone={TONES.reopen}
          onPress={onReopen}
          isDisabled={isReopening}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  busy: { opacity: 0.5 },
  label: { fontSize: 13, fontWeight: '600' },
});

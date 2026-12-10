/**
 * Reported → Assigned → In Progress → Resolved → Closed, with the issue's step
 * highlighted. Escalation is not a step: an escalated issue is still open,
 * assigned or in progress, and is called out by its own pill.
 */

import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueStatus } from '@civic/api-types';

import { useTheme } from '../../../theme';

const STEPS: { status: IssueStatus; label: string }[] = [
  { status: 'open', label: 'Reported' },
  { status: 'assigned', label: 'Assigned' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'resolved', label: 'Resolved' },
  { status: 'closed', label: 'Closed' },
];
const DOT_SIZE = 24;

export default function IssueProgress({ status }: { status: string }) {
  const theme = useTheme();
  const currentIndex = Math.max(0, STEPS.findIndex((step) => step.status === status));

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${currentIndex + 1} of ${STEPS.length}: ${STEPS[currentIndex].label}`}
    >
      {STEPS.map((step, index) => {
        const isCompleted = index <= currentIndex;
        const isCurrent = index === currentIndex;
        const isLast = index === STEPS.length - 1;
        return (
          <View key={step.status} style={[styles.step, !isLast && styles.stepWithLine]}>
            <View style={styles.dotColumn}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: isCompleted ? theme.colors.primary : theme.colors['neutral-soft'] },
                  isCurrent && { borderWidth: 3, borderColor: theme.colors['primary-soft'] },
                ]}
              >
                {isCompleted && <Ionicons name="checkmark" size={14} color={theme.colors['on-primary']} />}
              </View>
              <Text
                style={[
                  styles.label,
                  { color: isCompleted ? theme.colors.ink : theme.colors['ink-subtle'] },
                  isCurrent && styles.labelCurrent,
                ]}
              >
                {step.label}
              </Text>
            </View>
            {!isLast && (
              <View
                style={[
                  styles.line,
                  { backgroundColor: index < currentIndex ? theme.colors.primary : theme.colors['neutral-soft'] },
                ]}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginTop: 16, marginBottom: 40, paddingHorizontal: 8 },
  step: { flexDirection: 'row', alignItems: 'center' },
  stepWithLine: { flex: 1 },
  dotColumn: { alignItems: 'center' },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  label: { position: 'absolute', top: DOT_SIZE + 4, width: 72, left: -24, textAlign: 'center', fontSize: 11 },
  labelCurrent: { fontWeight: '700' },
  line: { flex: 1, height: 2, marginHorizontal: 4 },
});

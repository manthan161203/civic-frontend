/**
 * Reported → Assigned → In Progress → Resolved → Closed, with the issue's step
 * highlighted. Escalation is not a step: an escalated issue is still open,
 * assigned or in progress, and is called out by its own badge.
 */

import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssueStatus } from '@civic/api-types';

const STEPS: { status: IssueStatus; label: string }[] = [
  { status: 'open', label: 'Reported' },
  { status: 'assigned', label: 'Assigned' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'resolved', label: 'Resolved' },
  { status: 'closed', label: 'Closed' },
];

export default function IssueProgress({ status }: { status: string }) {
  const currentIndex = Math.max(0, STEPS.findIndex((step) => step.status === status));

  return (
    <View style={styles.row}>
      {STEPS.map((step, index) => {
        const isCompleted = index <= currentIndex;
        const isCurrent = index === currentIndex;
        const isLast = index === STEPS.length - 1;
        return (
          <View key={step.status} style={[styles.step, !isLast && styles.stepWithLine]}>
            <View style={styles.dotColumn}>
              <View style={[styles.dot, isCompleted && styles.dotCompleted, isCurrent && styles.dotCurrent]}>
                {isCompleted && <Ionicons name="checkmark" size={16} color="#fff" />}
              </View>
              <Text style={[styles.label, isCompleted && styles.labelCompleted, isCurrent && styles.labelCurrent]}>
                {step.label}
              </Text>
            </View>
            {!isLast && <View style={[styles.line, index < currentIndex && styles.lineCompleted]} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginTop: 24, marginBottom: 20, paddingHorizontal: 10 },
  step: { flexDirection: 'row', alignItems: 'center' },
  stepWithLine: { flex: 1 },
  dotColumn: { alignItems: 'center' },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: { backgroundColor: '#1a56db' },
  dotCurrent: { borderWidth: 4, borderColor: '#bfdbfe' },
  label: {
    position: 'absolute',
    top: 32,
    width: 70,
    textAlign: 'center',
    left: -21,
    fontSize: 10,
    color: '#9ca3af',
    fontWeight: '500',
  },
  labelCompleted: { color: '#111827' },
  labelCurrent: { fontWeight: '700' },
  line: { flex: 1, height: 3, backgroundColor: '#f3f4f6', marginHorizontal: 4 },
  lineCompleted: { backgroundColor: '#1a56db' },
});

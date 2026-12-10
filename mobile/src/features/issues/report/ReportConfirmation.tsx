/**
 * After sending: a reference number and what happens next (GOV.UK confirmation page), or,
 * offline, that the report waits on the phone. The result is announced to screen readers.
 */

import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { useTheme } from '../../../theme';

/** The short id officials and notifications use ("Issue #1A2B3C4D"). */
const REFERENCE_LENGTH = 8;

export type ReportOutcome = { kind: 'reported'; issueId: string } | { kind: 'saved_offline' };

interface ReportConfirmationProps {
  outcome: ReportOutcome;
  onOpenReport: (issueId: string) => void;
  onReportAnother: () => void;
  onGoHome: () => void;
}

const NEXT_STEPS = [
  'An official checks it and sends a worker, usually within a day.',
  'You get a notification each time it moves: assigned, being fixed, fixed.',
  'Once it is fixed you can rate the fix, or say it is not fixed.',
];

export default function ReportConfirmation({ outcome, onOpenReport, onReportAnother, onGoHome }: ReportConfirmationProps) {
  const theme = useTheme();
  const isReported = outcome.kind === 'reported';
  const reference = isReported ? outcome.issueId.slice(0, REFERENCE_LENGTH).toUpperCase() : null;
  const heading = isReported ? 'Report sent' : 'Saved on your phone';

  // Screen readers hear the result, not just the tap on the button that sent it.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(reference ? `${heading}. Your reference is ${reference}.` : heading);
  }, [heading, reference]);

  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.canvas }]}>
      <View
        style={[
          styles.banner,
          {
            backgroundColor: isReported ? theme.colors['success-soft'] : theme.colors['warning-soft'],
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        <Ionicons
          name={isReported ? 'checkmark-circle' : 'cloud-offline-outline'}
          size={40}
          color={isReported ? theme.colors.success : theme.colors.warning}
        />
        <Text
          style={[theme.type.title, styles.center, { color: theme.colors.ink }]}
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
        >
          {heading}
        </Text>
        {reference ? (
          <Text style={[theme.type.body, styles.center, { color: theme.colors.ink }]}>
            Your reference is <Text style={styles.reference}>#{reference}</Text>
          </Text>
        ) : (
          <Text style={[theme.type.body, styles.center, { color: theme.colors.ink }]}>
            It is sent with its photos as soon as you are back online. You do not need to do anything.
          </Text>
        )}
      </View>

      {isReported && (
        <View style={styles.next}>
          <Text style={[theme.type.heading, { color: theme.colors.ink }]} accessibilityRole="header">
            What happens next
          </Text>
          {NEXT_STEPS.map((step, index) => (
            <View key={step} style={styles.nextRow}>
              <Text style={[theme.type.label, styles.number, { color: theme.colors.primary }]}>{index + 1}</Text>
              <Text style={[theme.type.body, styles.flex, { color: theme.colors.ink }]}>{step}</Text>
            </View>
          ))}
        </View>
      )}

      {isReported && (
        <Pressable
          style={({ pressed }) => [
            styles.primary,
            { backgroundColor: theme.colors.primary, borderRadius: theme.radius.lg },
            pressed && styles.pressed,
          ]}
          onPress={() => onOpenReport(outcome.issueId)}
          accessibilityRole="button"
        >
          <Text style={[theme.type.label, styles.bold, { color: theme.colors['on-primary'] }]}>Follow your report</Text>
        </Pressable>
      )}
      <Pressable
        style={({ pressed }) => [
          styles.secondary,
          { borderColor: theme.colors['border-strong'], borderRadius: theme.radius.lg },
          pressed && styles.pressed,
        ]}
        onPress={isReported ? onReportAnother : onGoHome}
        accessibilityRole="button"
      >
        <Text style={[theme.type.label, { color: theme.colors.ink }]}>
          {isReported ? 'Report another problem' : 'Back to home'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 16 },
  banner: { alignItems: 'center', gap: 8, padding: 20 },
  center: { textAlign: 'center' },
  reference: { fontWeight: '800', letterSpacing: 1 },
  next: { gap: 10 },
  nextRow: { flexDirection: 'row', gap: 12 },
  number: { width: 16, textAlign: 'center' },
  flex: { flex: 1 },
  primary: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  bold: { fontWeight: '700' },
  pressed: { opacity: 0.75 },
});

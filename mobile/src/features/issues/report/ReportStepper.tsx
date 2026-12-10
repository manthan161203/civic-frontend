/**
 * "Step 2 of 4: Place" as text, with a segment per step underneath (USWDS step indicator:
 * three or more steps get one, and the step number is always written out).
 */

import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../../theme';

interface ReportStepperProps {
  steps: readonly string[];
  currentIndex: number;
}

export default function ReportStepper({ steps, currentIndex }: ReportStepperProps) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider }]}>
      <Text
        style={[theme.type.label, { color: theme.colors['ink-muted'] }]}
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
      >
        Step {currentIndex + 1} of {steps.length}: <Text style={{ color: theme.colors.ink }}>{steps[currentIndex]}</Text>
      </Text>
      <View style={styles.segments} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((step, index) => (
          <View
            key={step}
            style={[
              styles.segment,
              {
                borderRadius: theme.radius.full,
                backgroundColor: index <= currentIndex ? theme.colors.primary : theme.colors['neutral-soft'],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  segments: { flexDirection: 'row', gap: 6, marginTop: 8 },
  segment: { flex: 1, height: 4 },
});

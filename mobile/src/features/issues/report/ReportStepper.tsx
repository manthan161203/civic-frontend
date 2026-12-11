/**
 * "Step 2 of 4 · Place" as text, with a bar per step underneath (USWDS step indicator: three
 * or more steps get one, and the step number is always written out). Done steps are primary,
 * the current one carries the brand gradient, the rest are grey.
 */

import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { splitAtPlaceholder, useT } from '@/i18n';

import { useTheme } from '../../../theme';

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 0 };

interface ReportStepperProps {
  steps: readonly string[];
  currentIndex: number;
}

export default function ReportStepper({ steps, currentIndex }: ReportStepperProps) {
  const theme = useTheme();
  const t = useT();
  const [beforeName, afterName] = splitAtPlaceholder(
    t('issue.report.stepOf', { step: currentIndex + 1, total: steps.length }),
    'name',
  );
  const [, middle, ...rest] = theme.brandGradient;
  const end = rest[rest.length - 1] ?? middle;
  return (
    <View style={styles.wrap}>
      <Text
        style={[theme.type.caption, styles.text, { color: theme.colors['ink-subtle'] }]}
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
      >
        {beforeName}
        <Text style={[theme.fonts.semibold, { color: theme.colors.ink }]}>{steps[currentIndex]}</Text>
        {afterName}
      </Text>
      <View style={styles.segments} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((step, index) =>
          index === currentIndex ? (
            <LinearGradient
              key={step}
              colors={[middle, end]}
              start={GRADIENT_START}
              end={GRADIENT_END}
              style={[styles.segment, { borderRadius: theme.radius.full }]}
            />
          ) : (
            <View
              key={step}
              style={[
                styles.segment,
                {
                  borderRadius: theme.radius.full,
                  backgroundColor: index < currentIndex ? theme.colors.primary : theme.colors.border,
                },
              ]}
            />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 4 },
  text: { textAlign: 'center' },
  segments: { flexDirection: 'row', gap: 6, marginTop: 12 },
  segment: { flex: 1, height: 5 },
});

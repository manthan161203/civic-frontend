/** How urgent the reporter thinks the problem is, with what each level means. */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IssuePriority } from '@civic/api-types';
import { getIssuePriorityLabel } from '@civic/domain';

import { useTheme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';

const PRIORITIES: IssuePriority[] = ['low', 'medium', 'high', 'urgent'];

const PRIORITY_HINTS: Readonly<Record<IssuePriority, string>> = {
  low: 'An annoyance; it can wait a few days.',
  medium: 'Needs fixing this week.',
  high: 'Getting worse, or affecting many people.',
  urgent: 'Someone could get hurt.',
};

interface PriorityPickerProps {
  priority: IssuePriority;
  onChange: (priority: IssuePriority) => void;
}

export default function PriorityPicker({ priority, onChange }: PriorityPickerProps) {
  const theme = useTheme();
  const reportStyles = useReportStyles();
  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question}>How urgent is it?</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="How urgent it is">
        {PRIORITIES.map((option) => {
          const isSelected = priority === option;
          return (
            <Pressable
              key={option}
              style={[
                styles.option,
                {
                  borderRadius: theme.radius.md,
                  borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                },
              ]}
              onPress={() => onChange(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityHint={PRIORITY_HINTS[option]}
            >
              <Text style={[theme.type.label, { color: isSelected ? theme.colors['on-primary'] : theme.colors.ink }]}>
                {getIssuePriorityLabel(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[theme.type.caption, styles.hint, { color: theme.colors['ink-muted'] }]}>
        {PRIORITY_HINTS[priority]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  option: { flex: 1, minHeight: 48, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: 8 },
});

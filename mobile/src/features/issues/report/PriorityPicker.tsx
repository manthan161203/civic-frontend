/** How urgent the reporter thinks the problem is, with what each level means. */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IssuePriority } from '@civic/api-types';
import { getIssuePriorityLabel } from '@civic/domain';

import { useTheme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';
import { useLanguage, useT } from '@/i18n';

const PRIORITIES: IssuePriority[] = ['low', 'medium', 'high', 'urgent'];

const PRIORITY_HINT_KEYS: Readonly<Record<IssuePriority, string>> = {
  low: 'issue.report.priorityHintLow',
  medium: 'issue.report.priorityHintMedium',
  high: 'issue.report.priorityHintHigh',
  urgent: 'issue.report.priorityHintUrgent',
};

interface PriorityPickerProps {
  priority: IssuePriority;
  onChange: (priority: IssuePriority) => void;
}

export default function PriorityPicker({ priority, onChange }: PriorityPickerProps) {
  const language = useLanguage();
  const t = useT();
  const theme = useTheme();
  const reportStyles = useReportStyles();
  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question}>{t('issue.report.priorityQuestion')}</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={t('issue.report.reviewPriority')}>
        {PRIORITIES.map((option) => {
          const isSelected = priority === option;
          return (
            <Pressable
              key={option}
              style={({ pressed }) => [
                styles.option,
                {
                  borderRadius: theme.radius.full,
                  borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  borderWidth: isSelected ? 2 : 1,
                  backgroundColor: isSelected ? theme.colors['primary-soft'] : theme.colors.surface,
                },
                pressed && styles.pressed,
              ]}
              onPress={() => onChange(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityHint={t(PRIORITY_HINT_KEYS[option])}
            >
              <Text style={[theme.type.label, { color: isSelected ? theme.colors.primary : theme.colors['ink-muted'] }]}>
                {getIssuePriorityLabel(option, language)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[theme.type.caption, styles.hint, { color: theme.colors['ink-muted'] }]}>
        {t(PRIORITY_HINT_KEYS[priority])}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  option: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  hint: { marginTop: 8 },
});

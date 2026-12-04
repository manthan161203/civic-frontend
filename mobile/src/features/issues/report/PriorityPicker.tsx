/** How urgent the reporter thinks the problem is. */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { IssuePriority } from '@civic/api-types';

import { reportStyles } from './issueReport.styles';

const PRIORITIES: IssuePriority[] = ['low', 'medium', 'high', 'urgent'];

interface PriorityPickerProps {
  priority: IssuePriority;
  onChange: (priority: IssuePriority) => void;
}

export default function PriorityPicker({ priority, onChange }: PriorityPickerProps) {
  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.sectionTitle}>Priority</Text>
      <View style={styles.row}>
        {PRIORITIES.map((option) => {
          const isSelected = priority === option;
          return (
            <TouchableOpacity
              key={option}
              style={[styles.option, isSelected && styles.optionSelected]}
              onPress={() => onChange(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  option: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  optionSelected: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  optionText: { fontSize: 13, color: '#374151', textTransform: 'capitalize' },
  optionTextSelected: { color: '#fff', fontWeight: '600' },
});

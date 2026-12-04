/**
 * The kind of problem: a built-in type, an admin-approved custom type, or
 * "other" with the citizen's own label.
 *
 * Custom types are reported as `other` with their label, because the backend
 * accepts only the built-in types (`ISSUE_TYPES`).
 */

import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ISSUE_TYPES, getIssueTypeLabel, type IssueType } from '@civic/domain';
import type { CustomIssueTypeResponse } from '@civic/api-types';

import { reportStyles } from './issueReport.styles';

export interface IssueTypeChoice {
  issueType: IssueType;
  /** The custom label, sent only with `other`. */
  customLabel: string;
}

interface IssueTypePickerProps {
  choice: IssueTypeChoice;
  customTypes: CustomIssueTypeResponse[];
  onChange: (choice: IssueTypeChoice) => void;
}

const CUSTOM_LABEL_MAX_LENGTH = 100;

/** The approved custom type the choice stands for, if it is one. */
export function findChosenCustomType(
  choice: IssueTypeChoice,
  customTypes: CustomIssueTypeResponse[],
): CustomIssueTypeResponse | undefined {
  if (choice.issueType !== 'other') return undefined;
  return customTypes.find((customType) => customType.label === choice.customLabel);
}

export default function IssueTypePicker({ choice, customTypes, onChange }: IssueTypePickerProps) {
  const chosenCustomType = findChosenCustomType(choice, customTypes);

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.sectionTitle}>Issue Type</Text>
      <View style={styles.grid}>
        {ISSUE_TYPES.map((issueType) => {
          const isSelected = choice.issueType === issueType && !chosenCustomType;
          return (
            <TouchableOpacity
              key={issueType}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => onChange({ issueType, customLabel: '' })}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{getIssueTypeLabel(issueType)}</Text>
            </TouchableOpacity>
          );
        })}
        {customTypes.map((customType) => {
          const isSelected = chosenCustomType?.slug === customType.slug;
          return (
            <TouchableOpacity
              key={customType.slug}
              style={[styles.chip, isSelected && styles.customChipSelected]}
              onPress={() => onChange({ issueType: 'other', customLabel: customType.label })}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{customType.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {choice.issueType === 'other' && !chosenCustomType && (
        <TextInput
          style={[reportStyles.input, styles.customLabelInput]}
          placeholder="Describe the issue type (e.g. Broken bench)"
          value={choice.customLabel}
          onChangeText={(customLabel) => onChange({ issueType: 'other', customLabel })}
          maxLength={CUSTOM_LABEL_MAX_LENGTH}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1.5, borderColor: '#e5e7eb' },
  chipSelected: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  customChipSelected: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  chipText: { fontSize: 13, color: '#374151', textTransform: 'capitalize' },
  chipTextSelected: { color: '#fff', fontWeight: '600' },
  customLabelInput: { marginTop: 10 },
});

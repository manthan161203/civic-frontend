/**
 * The kind of problem: a built-in type, an admin-approved custom type, or
 * "other" with the citizen's own label.
 *
 * Custom types are reported as `other` with their label, because the backend
 * accepts only the built-in types (`ISSUE_TYPES`).
 */

import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ISSUE_TYPES, getIssueTypeLabel, type IssueType } from '@civic/domain';
import type { CustomIssueTypeResponse } from '@civic/api-types';

import { useTheme, type Theme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';

export interface IssueTypeChoice {
  issueType: IssueType;
  /** The custom label, sent only with `other`. */
  customLabel: string;
}

interface IssueTypePickerProps {
  choice: IssueTypeChoice;
  customTypes: CustomIssueTypeResponse[];
  onChange: (choice: IssueTypeChoice) => void;
  /** Shown under the "other" label field until it is filled in. */
  error?: string;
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

/** The label a reader sees for the choice: the custom label, or the type's own. */
export function describeIssueTypeChoice(choice: IssueTypeChoice): string {
  if (choice.issueType === 'other' && choice.customLabel.trim()) return choice.customLabel.trim();
  return getIssueTypeLabel(choice.issueType);
}

function Chip({ label, isSelected, onPress, theme }: { label: string; isSelected: boolean; onPress: () => void; theme: Theme }) {
  return (
    <Pressable
      style={[
        styles.chip,
        {
          borderRadius: theme.radius.full,
          borderColor: isSelected ? theme.colors.primary : theme.colors.border,
          backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
        },
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
    >
      <Text style={[theme.type.label, { color: isSelected ? theme.colors['on-primary'] : theme.colors.ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function IssueTypePicker({ choice, customTypes, onChange, error }: IssueTypePickerProps) {
  const theme = useTheme();
  const reportStyles = useReportStyles();
  const chosenCustomType = findChosenCustomType(choice, customTypes);

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question}>What kind of problem is it?</Text>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Kind of problem">
        {ISSUE_TYPES.map((issueType) => (
          <Chip
            key={issueType}
            label={getIssueTypeLabel(issueType)}
            isSelected={choice.issueType === issueType && !chosenCustomType}
            onPress={() => onChange({ issueType, customLabel: '' })}
            theme={theme}
          />
        ))}
        {customTypes.map((customType) => (
          <Chip
            key={customType.slug}
            label={customType.label}
            isSelected={chosenCustomType?.slug === customType.slug}
            onPress={() => onChange({ issueType: 'other', customLabel: customType.label })}
            theme={theme}
          />
        ))}
      </View>
      {choice.issueType === 'other' && !chosenCustomType && (
        <>
          <Text style={reportStyles.label}>Name the kind of problem</Text>
          <TextInput
            style={[reportStyles.input, error ? reportStyles.inputInvalid : null]}
            placeholder="For example: broken bench"
            placeholderTextColor={theme.colors['ink-subtle']}
            accessibilityLabel="Name the kind of problem"
            value={choice.customLabel}
            onChangeText={(customLabel) => onChange({ issueType: 'other', customLabel })}
            maxLength={CUSTOM_LABEL_MAX_LENGTH}
          />
          {error ? (
            <Text style={reportStyles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5 },
});

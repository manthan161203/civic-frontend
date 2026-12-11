/**
 * The kind of problem: a built-in type, an admin-approved custom type, or
 * "other" with the citizen's own label.
 *
 * Custom types are reported as `other` with their label, because the backend
 * accepts only the built-in types (`ISSUE_TYPES`).
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ISSUE_TYPES, getIssueTypeLabel, type IssueType } from '@civic/domain';
import type { CustomIssueTypeResponse } from '@civic/api-types';

import Icon, { type IconName } from '../../../components/ui/Icon';
import TextField from '../../../components/ui/TextField';
import { useTheme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';
import { getLanguage, useLanguage, useT } from '@/i18n';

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
  return getIssueTypeLabel(choice.issueType, getLanguage());
}

/** The icon each built-in type is drawn with; custom types share one. */
const TYPE_ICONS: Readonly<Record<IssueType, IconName>> = {
  pothole: 'construction',
  streetlight: 'lightbulb',
  garbage: 'trash-bin',
  drain: 'layers',
  water: 'droplet',
  other: 'more',
};
const CUSTOM_TYPE_ICON: IconName = 'flag';

interface TypeTileProps {
  label: string;
  icon: IconName;
  isSelected: boolean;
  onPress: () => void;
}

function TypeTile({ label, icon, isSelected, onPress }: TypeTileProps) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.tile,
        {
          borderRadius: theme.radius.md,
          borderColor: isSelected ? colors.primary : colors.border,
          borderWidth: isSelected ? 2 : 1,
          backgroundColor: isSelected ? colors['primary-soft'] : colors.surface,
        },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
    >
      <Icon name={icon} size={22} color={isSelected ? colors.primary : colors['ink-muted']} />
      <Text
        style={[theme.type.caption, theme.fonts.semibold, styles.tileLabel, { color: isSelected ? colors.primary : colors['ink-muted'] }]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function IssueTypePicker({ choice, customTypes, onChange, error }: IssueTypePickerProps) {
  const language = useLanguage();
  const t = useT();
  const reportStyles = useReportStyles();
  const chosenCustomType = findChosenCustomType(choice, customTypes);

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question}>{t('issue.report.typeQuestion')}</Text>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={t('issue.report.reviewType')}>
        {ISSUE_TYPES.map((issueType) => (
          <TypeTile
            key={issueType}
            label={getIssueTypeLabel(issueType, language)}
            icon={TYPE_ICONS[issueType]}
            isSelected={choice.issueType === issueType && !chosenCustomType}
            onPress={() => onChange({ issueType, customLabel: '' })}
          />
        ))}
        {customTypes.map((customType) => (
          <TypeTile
            key={customType.slug}
            label={customType.label}
            icon={CUSTOM_TYPE_ICON}
            isSelected={chosenCustomType?.slug === customType.slug}
            onPress={() => onChange({ issueType: 'other', customLabel: customType.label })}
          />
        ))}
      </View>
      {choice.issueType === 'other' && !chosenCustomType && (
        <View style={styles.customField}>
          <TextField
            label={t('issue.report.customLabel')}
            placeholder={t('issue.report.customLabelPlaceholder')}
            value={choice.customLabel}
            onChangeText={(customLabel) => onChange({ issueType: 'other', customLabel })}
            maxLength={CUSTOM_LABEL_MAX_LENGTH}
            error={error}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tile: {
    flexBasis: '30%',
    flexGrow: 1,
    maxWidth: '33%',
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  tileLabel: { textAlign: 'center' },
  pressed: { opacity: 0.8 },
  customField: { marginTop: 14 },
});

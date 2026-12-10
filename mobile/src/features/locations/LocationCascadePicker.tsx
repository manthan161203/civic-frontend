/**
 * District → taluka → ward, as three dropdowns read from the one cached tree.
 *
 * Picking a level clears the levels below it. The profile screen had three
 * copies of this, each loading talukas and wards with its own requests.
 */

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  findTalukas,
  findWards,
  type LocationLevel,
  type LocationNode,
  type LocationSelection,
} from '@civic/domain';

import Icon from '../../components/ui/Icon';
import { useTheme } from '../../theme';
import { useLocationTree } from './useLocationTree';

export const EMPTY_LOCATION_SELECTION: LocationSelection = { district: null, taluka: null, ward: null };

interface LocationCascadePickerProps {
  selection: LocationSelection;
  onChange: (selection: LocationSelection) => void;
  /** Marks the three labels as required with an asterisk. */
  isRequired?: boolean;
}

interface LevelDropdownProps<T extends LocationNode> {
  label: string;
  placeholder: string;
  options: readonly T[];
  selected: T | null;
  isOpen: boolean;
  isEnabled: boolean;
  describe: (option: T) => string;
  onToggle: () => void;
  onPick: (option: T) => void;
}

function LevelDropdown<T extends LocationNode>({
  label,
  placeholder,
  options,
  selected,
  isOpen,
  isEnabled,
  describe,
  onToggle,
  onPick,
}: LevelDropdownProps<T>) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View style={styles.fieldGroup}>
      <Text style={[theme.type.label, { color: colors['ink-muted'] }]}>{label}</Text>
      <Pressable
        style={[
          styles.dropdownButton,
          {
            borderRadius: theme.radius.md,
            borderColor: isOpen ? colors.primary : colors.border,
            backgroundColor: isEnabled ? colors['surface-alt'] : colors['neutral-soft'],
          },
          !isEnabled && styles.disabled,
        ]}
        onPress={onToggle}
        disabled={!isEnabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: isOpen, disabled: !isEnabled }}
      >
        <Text
          style={[
            theme.type.body,
            selected ? theme.fonts.medium : null,
            styles.flex,
            { color: selected ? colors.ink : colors['ink-subtle'] },
          ]}
          numberOfLines={1}
        >
          {selected ? describe(selected) : placeholder}
        </Text>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors['ink-muted']} />
      </Pressable>
      {isOpen && (
        <View
          style={[
            styles.dropdownMenu,
            theme.elevation[2],
            { borderRadius: theme.radius.md, borderColor: colors.border, backgroundColor: colors['surface-raised'] },
          ]}
        >
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {options.map((option, index) => {
              const isSelected = selected?.id === option.id;
              return (
                <Pressable
                  key={option.id}
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
                    (isSelected || pressed) && { backgroundColor: colors['primary-soft'] },
                  ]}
                  onPress={() => onPick(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      theme.type.body,
                      isSelected ? theme.fonts.semibold : null,
                      styles.flex,
                      { color: isSelected ? colors.primary : colors.ink },
                    ]}
                  >
                    {describe(option)}
                  </Text>
                  {isSelected ? <Icon name="check" size={18} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

export default function LocationCascadePicker({ selection, onChange, isRequired = false }: LocationCascadePickerProps) {
  const { tree, isLoading } = useLocationTree();
  const [openLevel, setOpenLevel] = useState<LocationLevel | null>(null);
  const requiredMark = isRequired ? ' *' : '';
  const toggle = (level: LocationLevel) => setOpenLevel((current) => (current === level ? null : level));

  return (
    <View>
      <LevelDropdown
        label={`District${requiredMark}`}
        placeholder={isLoading ? 'Loading…' : '-- Select District --'}
        options={tree}
        selected={selection.district}
        isOpen={openLevel === 'district'}
        isEnabled={!isLoading}
        describe={(district) => district.name}
        onToggle={() => toggle('district')}
        onPick={(district) => {
          setOpenLevel(null);
          onChange({ district, taluka: null, ward: null });
        }}
      />
      <LevelDropdown
        label={`Taluka${requiredMark}`}
        placeholder="-- Select Taluka --"
        options={findTalukas(tree, selection.district?.id)}
        selected={selection.taluka}
        isOpen={openLevel === 'taluka'}
        isEnabled={Boolean(selection.district)}
        describe={(taluka) => taluka.name}
        onToggle={() => toggle('taluka')}
        onPick={(taluka) => {
          setOpenLevel(null);
          onChange({ district: selection.district, taluka, ward: null });
        }}
      />
      <LevelDropdown
        label={`Ward${requiredMark}`}
        placeholder="-- Select Ward --"
        options={findWards(tree, selection.taluka?.id)}
        selected={selection.ward}
        isOpen={openLevel === 'ward'}
        isEnabled={Boolean(selection.taluka)}
        describe={(ward) => `${ward.name} (${ward.ward_number})`}
        onToggle={() => toggle('ward')}
        onPick={(ward) => {
          setOpenLevel(null);
          onChange({ ...selection, ward });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { marginBottom: 16, gap: 6 },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  disabled: { opacity: 0.6 },
  flex: { flex: 1 },
  dropdownMenu: { borderWidth: StyleSheet.hairlineWidth, marginTop: 4, maxHeight: 240, overflow: 'hidden' },
  dropdownScroll: { maxHeight: 240 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
});

/**
 * District → taluka → ward, as three dropdowns read from the one cached tree.
 *
 * Picking a level clears the levels below it. The profile screen had three
 * copies of this, each loading talukas and wards with its own requests.
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import {
  findTalukas,
  findWards,
  type LocationLevel,
  type LocationNode,
  type LocationSelection,
} from '@civic/domain';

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
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.dropdownButton, !isEnabled && styles.dropdownButtonDisabled]}
        onPress={onToggle}
        disabled={!isEnabled}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={[styles.dropdownButtonText, !isEnabled && styles.dropdownButtonTextDisabled]}>
          {selected ? describe(selected) : placeholder}
        </Text>
        <Ionicons
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={isEnabled ? '#374151' : '#d1d5db'}
        />
      </TouchableOpacity>
      {isOpen && (
        <View style={styles.dropdownMenu}>
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {options.map((option) => {
              const isSelected = selected?.id === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                  onPress={() => onPick(option)}
                >
                  <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                    {describe(option)}
                  </Text>
                </TouchableOpacity>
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
  fieldGroup: { marginBottom: 18 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  dropdownButtonDisabled: { backgroundColor: '#f3f4f6', borderColor: '#e5e7eb' },
  dropdownButtonText: { fontSize: 15, color: '#111827' },
  dropdownButtonTextDisabled: { color: '#9ca3af' },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    marginTop: 8,
    maxHeight: 200,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  dropdownScroll: { maxHeight: 150 },
  dropdownItem: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  dropdownItemSelected: { backgroundColor: '#f3f4f6' },
  dropdownItemText: { fontSize: 14, color: '#374151' },
  dropdownItemTextSelected: { color: '#1a56db', fontWeight: '600' },
});

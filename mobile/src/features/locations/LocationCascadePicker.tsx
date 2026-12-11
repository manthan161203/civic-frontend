/**
 * District → taluka → ward, as three fields, each loaded only when it is needed: every
 * district, then the talukas of the district picked, then the wards of the taluka picked
 * (`locations.queries.ts`).
 *
 * A field opens its choices in a full-height sheet with the search box at the top and the list
 * under it, all above the keyboard. The list used to open inline inside the page's scroll
 * view, so on Android the matches were drawn under the keyboard and, in setup, the open list
 * could slide under the header where it could not be tapped.
 *
 * Picking a level clears the levels below it.
 */

import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { LocationNode, LocationSelection, WardNode } from '@civic/domain';

import ErrorState from '../../components/ErrorState';
import Icon from '../../components/ui/Icon';
import Sheet from '../../components/ui/Sheet';
import { useT } from '@/i18n';
import { useTheme } from '../../theme';
import { useDistricts, useTalukas, useWards } from './locations.queries';

export { EMPTY_LOCATION_SELECTION } from './locations.queries';

// Rural talukas list 100+ gram panchayats, so a long level gets a search box.
const SEARCH_THRESHOLD = 15;

interface LocationCascadePickerProps {
  selection: LocationSelection;
  onChange: (selection: LocationSelection) => void;
  /** Marks the three labels as required with an asterisk. */
  isRequired?: boolean;
}

/** Every text one level shows, as keys: "Choose a ward" and its kin are whole sentences per level. */
interface LevelKeys {
  labelKey: string;
  placeholderKey: string;
  openHintKey: string;
  chooseKey: string;
  searchKey: string;
  loadingKey: string;
}

const DISTRICT_KEYS: LevelKeys = {
  labelKey: 'citizen.locationPicker.districtLabel',
  placeholderKey: 'citizen.locationPicker.districtPlaceholder',
  openHintKey: 'citizen.locationPicker.districtOpenHint',
  chooseKey: 'citizen.locationPicker.districtChoose',
  searchKey: 'citizen.locationPicker.districtSearch',
  loadingKey: 'citizen.locationPicker.districtLoading',
};
const TALUKA_KEYS: LevelKeys = {
  labelKey: 'citizen.locationPicker.talukaLabel',
  placeholderKey: 'citizen.locationPicker.talukaPlaceholder',
  openHintKey: 'citizen.locationPicker.talukaOpenHint',
  chooseKey: 'citizen.locationPicker.talukaChoose',
  searchKey: 'citizen.locationPicker.talukaSearch',
  loadingKey: 'citizen.locationPicker.talukaLoading',
};
const WARD_KEYS: LevelKeys = {
  labelKey: 'citizen.locationPicker.wardLabel',
  placeholderKey: 'citizen.locationPicker.wardPlaceholder',
  openHintKey: 'citizen.locationPicker.wardOpenHint',
  chooseKey: 'citizen.locationPicker.wardChoose',
  searchKey: 'citizen.locationPicker.wardSearch',
  loadingKey: 'citizen.locationPicker.wardLoading',
};

interface LevelFieldProps<T extends LocationNode> {
  label: string;
  keys: LevelKeys;
  placeholder: string;
  options: readonly T[] | undefined;
  selected: T | null;
  isEnabled: boolean;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  describe: (option: T) => string;
  onPick: (option: T) => void;
}

function LevelField<T extends LocationNode>({
  label,
  keys,
  placeholder,
  options,
  selected,
  isEnabled,
  isLoading,
  error,
  onRetry,
  describe,
  onPick,
}: LevelFieldProps<T>) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const [isOpen, setIsOpen] = useState(false);
  // Cleared whenever the sheet opens or a choice is made, so it never outlives its list.
  const [query, setQuery] = useState('');
  const choices = options ?? [];
  const isSearchable = choices.length > SEARCH_THRESHOLD;
  const needle = query.trim().toLowerCase();
  // Anywhere in the name, not only at the start: "Raiya" finds "Old Raiya Road".
  const shown = needle ? choices.filter((option) => describe(option).toLowerCase().includes(needle)) : choices;

  const open = () => {
    setQuery('');
    setIsOpen(true);
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={[theme.type.label, { color: colors['ink-muted'] }]}>{label}</Text>
      <Pressable
        style={[
          styles.fieldButton,
          {
            borderRadius: theme.radius.md,
            borderColor: isOpen ? colors.primary : colors.border,
            backgroundColor: isEnabled ? colors['surface-alt'] : colors['neutral-soft'],
          },
          !isEnabled && styles.disabled,
        ]}
        onPress={open}
        disabled={!isEnabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t(keys.openHintKey)}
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
        <Icon name="chevron-down" size={20} color={colors['ink-muted']} />
      </Pressable>

      <Sheet
        isVisible={isOpen}
        onClose={() => setIsOpen(false)}
        title={t(keys.chooseKey)}
        isScrollable={false}
        isFullHeight
      >
        {isSearchable ? (
          <View
            style={[
              styles.searchRow,
              { borderRadius: theme.radius.md, borderColor: colors.border, backgroundColor: colors['surface-alt'] },
            ]}
          >
            <Icon name="search" size={18} color={colors['ink-subtle']} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t(keys.searchKey)}
              placeholderTextColor={colors['ink-subtle']}
              style={[theme.type.body, styles.flex, styles.searchInput, { color: colors.ink }]}
              autoCorrect={false}
              autoCapitalize="none"
              autoFocus
              returnKeyType="search"
              accessibilityLabel={t(keys.searchKey)}
            />
          </View>
        ) : null}
        {isLoading && !options ? (
          <ActivityIndicator style={styles.loading} color={colors.primary} accessibilityLabel={t(keys.loadingKey)} />
        ) : error && !options ? (
          <ErrorState error={error} onRetry={onRetry} compact />
        ) : (
          <FlatList
            data={shown}
            keyExtractor={(option) => option.id}
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListEmptyComponent={
              <Text style={[theme.type.body, styles.noMatch, { color: colors['ink-muted'] }]}>{t('citizen.locationPicker.noMatch')}</Text>
            }
            renderItem={({ item: option, index }) => {
              const isSelected = selected?.id === option.id;
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.option,
                    { borderRadius: theme.radius.md },
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
                    (isSelected || pressed) && { backgroundColor: colors['primary-soft'] },
                  ]}
                  onPress={() => {
                    setQuery('');
                    setIsOpen(false);
                    onPick(option);
                  }}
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
            }}
          />
        )}
      </Sheet>
    </View>
  );
}

export default function LocationCascadePicker({ selection, onChange, isRequired = false }: LocationCascadePickerProps) {
  const districts = useDistricts();
  const talukas = useTalukas(selection.district?.id);
  const wards = useWards(selection.taluka?.id);
  const t = useT();
  const requiredMark = isRequired ? ' *' : '';

  return (
    <View>
      <LevelField<LocationNode>
        label={`${t(DISTRICT_KEYS.labelKey)}${requiredMark}`}
        keys={DISTRICT_KEYS}
        placeholder={districts.isPending ? t('common.words.loading') : t(DISTRICT_KEYS.placeholderKey)}
        options={districts.data}
        selected={selection.district}
        isEnabled={!districts.isPending || Boolean(districts.error)}
        isLoading={districts.isFetching}
        error={districts.error}
        onRetry={() => districts.refetch()}
        describe={(district) => district.name}
        onPick={(district) => onChange({ district, taluka: null, ward: null })}
      />
      <LevelField<LocationNode>
        label={`${t(TALUKA_KEYS.labelKey)}${requiredMark}`}
        keys={TALUKA_KEYS}
        placeholder={t(TALUKA_KEYS.placeholderKey)}
        options={talukas.data}
        selected={selection.taluka}
        isEnabled={Boolean(selection.district)}
        isLoading={talukas.isFetching}
        error={talukas.error}
        onRetry={() => talukas.refetch()}
        describe={(taluka) => taluka.name}
        onPick={(taluka) => onChange({ district: selection.district, taluka, ward: null })}
      />
      <LevelField<WardNode>
        label={`${t(WARD_KEYS.labelKey)}${requiredMark}`}
        keys={WARD_KEYS}
        placeholder={t(WARD_KEYS.placeholderKey)}
        options={wards.data}
        selected={selection.ward}
        isEnabled={Boolean(selection.taluka)}
        isLoading={wards.isFetching}
        error={wards.error}
        onRetry={() => wards.refetch()}
        describe={(ward) => `${ward.name} (${ward.ward_number})`}
        onPick={(ward) => onChange({ ...selection, ward })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { marginBottom: 16, gap: 6 },
  fieldButton: {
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  searchInput: { minHeight: 46 },
  loading: { marginTop: 32 },
  noMatch: { paddingHorizontal: 16, paddingVertical: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
});

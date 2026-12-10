/**
 * Status, priority and sort for the citizen's own issues: one "Filters" button that says how
 * many are on, and a sheet with the choices. Three rows of chips used to push the list
 * half a screen down before the first issue.
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IssuePriority, IssueStatus } from '@civic/api-types';

import Button from '../../../components/ui/Button';
import Chip from '../../../components/ui/Chip';
import Sheet from '../../../components/ui/Sheet';
import { useTheme } from '../../../theme';
import type { IssueSort } from '../issues.api';
import { DEFAULT_FEED_FILTERS, type FeedFilters as Filters } from './useHomeFeed';

const STATUS_OPTIONS: { value: IssueStatus | null; label: string }[] = [
  { value: null, label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: IssuePriority | null; label: string }[] = [
  { value: null, label: 'Any priority' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const SORT_OPTIONS: { value: IssueSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'most_upvoted', label: 'Most voted' },
];

interface FeedFiltersProps {
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
}

interface ChoiceRowProps<T> {
  title: string;
  options: { value: T; label: string }[];
  chosen: T;
  onChoose: (value: T) => void;
}

function ChoiceRow<T>({ title, options, chosen, onChoose }: ChoiceRowProps<T>) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>{title}</Text>
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {options.map((option) => (
          <Chip
            key={option.label}
            label={option.label}
            variant="choice"
            isSelected={option.value === chosen}
            onPress={() => onChoose(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

export default function FeedFilters({ filters, onChange }: FeedFiltersProps) {
  const theme = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = [filters.status, filters.priority].filter(Boolean).length + (filters.sort !== DEFAULT_FEED_FILTERS.sort ? 1 : 0);
  const sortLabel = SORT_OPTIONS.find((option) => option.value === filters.sort)?.label ?? 'Newest first';

  return (
    <>
      <View style={styles.bar}>
        <Chip
          label={`Filters${activeCount ? ` · ${activeCount}` : ''}`}
          icon="sliders"
          isSelected={activeCount > 0}
          onPress={() => setIsOpen(true)}
          accessibilityLabel={activeCount ? `Filters, ${activeCount} on` : 'Filters'}
        />
        <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>{sortLabel}</Text>
      </View>

      <Sheet
        isVisible={isOpen}
        onClose={() => setIsOpen(false)}
        title="Filter your issues"
        footer={
          <View style={styles.actions}>
            <Button
              variant="secondary"
              onPress={() => onChange(DEFAULT_FEED_FILTERS)}
              disabled={activeCount === 0}
              style={styles.clear}
            >
              Clear
            </Button>
            <Button onPress={() => setIsOpen(false)} style={styles.show}>
              Show issues
            </Button>
          </View>
        }
      >
        <ChoiceRow title="Status" options={STATUS_OPTIONS} chosen={filters.status} onChoose={(status) => onChange({ status })} />
        <ChoiceRow
          title="Priority"
          options={PRIORITY_OPTIONS}
          chosen={filters.priority}
          onChoose={(priority) => onChange({ priority })}
        />
        <ChoiceRow title="Sort" options={SORT_OPTIONS} chosen={filters.sort} onChoose={(sort) => onChange({ sort })} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  group: { gap: 8 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 12 },
  clear: { flex: 1 },
  show: { flex: 2 },
});

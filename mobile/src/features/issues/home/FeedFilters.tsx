/**
 * Status, priority and sort for the citizen's own issues: one "Filters" button that says how
 * many are on, and a sheet with the choices. Three rows of chips used to push the list
 * half a screen down before the first issue.
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IssuePriority, IssueStatus } from '@civic/api-types';
import { getIssuePriorityLabel, getIssueStatusLabel } from '@civic/domain';
import { useLanguage, useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import Chip from '../../../components/ui/Chip';
import Sheet from '../../../components/ui/Sheet';
import { useTheme } from '../../../theme';
import type { IssueSort } from '../issues.api';
import { DEFAULT_FEED_FILTERS, type FeedFilters as Filters } from './useHomeFeed';

const STATUSES: readonly IssueStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITIES: readonly IssuePriority[] = ['urgent', 'high', 'medium', 'low'];

const SORT_OPTIONS: { value: IssueSort; labelKey: string }[] = [
  { value: 'newest', labelKey: 'issue.filters.sortNewest' },
  { value: 'oldest', labelKey: 'issue.filters.sortOldest' },
  { value: 'most_upvoted', labelKey: 'issue.filters.sortMostVoted' },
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
            key={String(option.value)}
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
  const t = useT();
  const language = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = [filters.status, filters.priority].filter(Boolean).length + (filters.sort !== DEFAULT_FEED_FILTERS.sort ? 1 : 0);
  const statusOptions: { value: IssueStatus | null; label: string }[] = [
    { value: null, label: t('issue.filters.anyStatus') },
    ...STATUSES.map((status) => ({ value: status, label: getIssueStatusLabel(status, language) })),
  ];
  const priorityOptions: { value: IssuePriority | null; label: string }[] = [
    { value: null, label: t('issue.filters.anyPriority') },
    ...PRIORITIES.map((priority) => ({ value: priority, label: getIssuePriorityLabel(priority, language) })),
  ];
  const sortOptions = SORT_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }));
  const sortLabel = sortOptions.find((option) => option.value === filters.sort)?.label ?? t('issue.filters.sortNewest');

  return (
    <>
      <View style={styles.bar}>
        <Chip
          label={activeCount ? t('issue.filters.buttonWithCount', { count: activeCount }) : t('issue.filters.button')}
          icon="sliders"
          isSelected={activeCount > 0}
          onPress={() => setIsOpen(true)}
          accessibilityLabel={activeCount ? t('issue.filters.buttonA11y', { count: activeCount }) : t('issue.filters.button')}
        />
        <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>{sortLabel}</Text>
      </View>

      <Sheet
        isVisible={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('issue.filters.title')}
        footer={
          <View style={styles.actions}>
            <Button
              variant="secondary"
              onPress={() => onChange(DEFAULT_FEED_FILTERS)}
              disabled={activeCount === 0}
              style={styles.clear}
            >
              {t('issue.filters.clear')}
            </Button>
            <Button onPress={() => setIsOpen(false)} style={styles.show}>
              {t('issue.filters.show')}
            </Button>
          </View>
        }
      >
        <ChoiceRow
          title={t('issue.filters.status')}
          options={statusOptions} chosen={filters.status} onChoose={(status) => onChange({ status })} />
        <ChoiceRow
          title={t('issue.filters.priority')}
          options={priorityOptions}
          chosen={filters.priority}
          onChoose={(priority) => onChange({ priority })}
        />
        <ChoiceRow title={t('issue.filters.sort')} options={sortOptions} chosen={filters.sort} onChoose={(sort) => onChange({ sort })} />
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

/**
 * Status, priority and sort for the citizen's own issues: one "Filters" button that says how
 * many are on, and a sheet with the choices. Three rows of chips used to push the list
 * half a screen down before the first issue.
 */

import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssuePriority, IssueStatus } from '@civic/api-types';

import { useTheme, type Theme } from '../../../theme';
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
  theme: Theme;
}

function ChoiceRow<T>({ title, options, chosen, onChoose, theme }: ChoiceRowProps<T>) {
  return (
    <View style={styles.group}>
      <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>{title}</Text>
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {options.map((option) => {
          const isChosen = option.value === chosen;
          return (
            <Pressable
              key={option.label}
              onPress={() => onChoose(option.value)}
              style={[
                styles.choice,
                {
                  borderRadius: theme.radius.full,
                  borderColor: isChosen ? theme.colors.primary : theme.colors.border,
                  backgroundColor: isChosen ? theme.colors['primary-soft'] : theme.colors.surface,
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: isChosen }}
            >
              <Text style={[theme.type.label, { color: isChosen ? theme.colors.primary : theme.colors.ink }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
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
      <View style={[styles.bar, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider }]}>
        <Pressable
          onPress={() => setIsOpen(true)}
          style={[
            styles.filterButton,
            {
              borderRadius: theme.radius.full,
              borderColor: activeCount ? theme.colors.primary : theme.colors['border-strong'],
              backgroundColor: activeCount ? theme.colors['primary-soft'] : theme.colors.surface,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={activeCount ? `Filters, ${activeCount} on` : 'Filters'}
        >
          <Ionicons name="options-outline" size={18} color={activeCount ? theme.colors.primary : theme.colors.ink} />
          <Text style={[theme.type.label, { color: activeCount ? theme.colors.primary : theme.colors.ink }]}>
            Filters{activeCount ? ` · ${activeCount}` : ''}
          </Text>
        </Pressable>
        <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{sortLabel}</Text>
      </View>

      <Modal visible={isOpen} transparent animationType="slide" onRequestClose={() => setIsOpen(false)}>
        <View style={styles.overlay}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setIsOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close filters"
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors['surface-raised'],
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
              },
            ]}
            accessibilityViewIsModal
          >
            <Text style={[theme.type.title, { color: theme.colors.ink }]} accessibilityRole="header">
              Filter your issues
            </Text>
            <ScrollView style={styles.scroll}>
              <ChoiceRow
                title="Status"
                options={STATUS_OPTIONS}
                chosen={filters.status}
                onChoose={(status) => onChange({ status })}
                theme={theme}
              />
              <ChoiceRow
                title="Priority"
                options={PRIORITY_OPTIONS}
                chosen={filters.priority}
                onChoose={(priority) => onChange({ priority })}
                theme={theme}
              />
              <ChoiceRow
                title="Sort"
                options={SORT_OPTIONS}
                chosen={filters.sort}
                onChoose={(sort) => onChange({ sort })}
                theme={theme}
              />
            </ScrollView>
            <View style={styles.actions}>
              <Pressable
                onPress={() => onChange(DEFAULT_FEED_FILTERS)}
                disabled={activeCount === 0}
                style={[
                  styles.action,
                  styles.clear,
                  { borderColor: theme.colors['border-strong'], borderRadius: theme.radius.lg },
                  activeCount === 0 && styles.dimmed,
                ]}
                accessibilityRole="button"
              >
                <Text style={[theme.type.label, { color: theme.colors.ink }]}>Clear</Text>
              </Pressable>
              <Pressable
                onPress={() => setIsOpen(false)}
                style={[styles.action, styles.show, { backgroundColor: theme.colors.primary, borderRadius: theme.radius.lg }]}
                accessibilityRole="button"
              >
                <Text style={[theme.type.label, styles.bold, { color: theme.colors['on-primary'] }]}>Show issues</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderWidth: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { padding: 20, paddingBottom: 28, maxHeight: '85%' },
  scroll: { flexGrow: 0 },
  group: { marginTop: 16, gap: 8 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  action: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  clear: { flex: 1, borderWidth: 1 },
  show: { flex: 2 },
  dimmed: { opacity: 0.5 },
  bold: { fontWeight: '700' },
});

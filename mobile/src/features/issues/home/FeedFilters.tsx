/** Status, priority and sort for the citizen's own issues. */

import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import type { IssuePriority, IssueStatus } from '@civic/api-types';

import { Colors, Radius, Spacing, Typography } from '../../../theme';
import type { IssueSort } from '../issues.api';
import type { FeedFilters as Filters } from './useHomeFeed';

const STATUS_OPTIONS: { value: IssueStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: IssuePriority | null; label: string; color: string | null }[] = [
  { value: null, label: 'All', color: null },
  { value: 'urgent', label: 'Urgent', color: Colors.danger },
  { value: 'high', label: 'High', color: Colors.warning },
  { value: 'medium', label: 'Medium', color: Colors.info },
  { value: 'low', label: 'Low', color: Colors.success },
];

const SORT_OPTIONS: { value: IssueSort; label: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { value: 'newest', label: 'Newest', icon: 'arrow-down' },
  { value: 'oldest', label: 'Oldest', icon: 'arrow-up' },
  { value: 'most_upvoted', label: 'Most voted', icon: 'thumbs-up' },
];

interface FeedFiltersProps {
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
}

export default function FeedFilters({ filters, onChange }: FeedFiltersProps) {
  return (
    <>
      <View style={styles.statusContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusRow}>
          {STATUS_OPTIONS.map(({ value, label }) => {
            const isSelected = filters.status === value;
            return (
              <TouchableOpacity
                key={label}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => onChange({ status: value })}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.prioritySection}>
        <Text style={styles.sectionLabel}>Priority</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.priorityRow}>
          {PRIORITY_OPTIONS.map(({ value, label, color }) => {
            const isSelected = filters.priority === value;
            const selectedColor = color ?? Colors.citizen;
            return (
              <TouchableOpacity
                key={label}
                style={[styles.priorityChip, isSelected && { backgroundColor: selectedColor, borderColor: selectedColor }]}
                onPress={() => onChange({ priority: value })}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                {color && <View style={[styles.priorityDot, { backgroundColor: isSelected ? Colors.white : color }]} />}
                <Text style={[styles.priorityText, isSelected && styles.priorityTextSelected]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.sortSection}>
        <Text style={styles.sortLabel}>Sort</Text>
        <View style={styles.sortGroup}>
          {SORT_OPTIONS.map(({ value, label, icon }) => {
            const isSelected = filters.sort === value;
            return (
              <TouchableOpacity
                key={value}
                style={[styles.sortButton, isSelected && styles.sortButtonSelected]}
                onPress={() => onChange({ sort: value })}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Ionicons name={icon} size={11} color={isSelected ? Colors.citizen : Colors.textLight} />
                <Text style={[styles.sortText, isSelected && styles.sortTextSelected]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </>
  );
}

const sectionLabel = {
  fontSize: 11,
  fontWeight: Typography.bold,
  color: Colors.textLight,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
} as const;

const styles = StyleSheet.create({
  statusContainer: { backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  statusRow: { paddingHorizontal: Spacing.lg, paddingVertical: 10, gap: Spacing.sm, alignItems: 'center', flexDirection: 'row' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.xl,
    backgroundColor: Colors.bgLight,
    minHeight: 32,
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: Colors.citizen },
  chipText: { fontSize: 13, fontWeight: Typography.semibold, color: Colors.textMuted },
  chipTextSelected: { color: Colors.white },
  prioritySection: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  sectionLabel: { ...sectionLabel, paddingHorizontal: Spacing.lg, marginBottom: Spacing.xs },
  priorityRow: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm, gap: 6, alignItems: 'center', flexDirection: 'row' },
  priorityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    minHeight: 30,
  },
  priorityDot: { width: 6, height: 6, borderRadius: 3 },
  priorityText: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textMuted },
  priorityTextSelected: { color: Colors.white },
  sortSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  sortLabel: sectionLabel,
  sortGroup: { flexDirection: 'row', gap: 6, flex: 1 },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flex: 1,
    justifyContent: 'center',
    minHeight: 30,
  },
  sortButtonSelected: { borderColor: Colors.citizen, backgroundColor: '#eff6ff' },
  sortText: { fontSize: 11, fontWeight: Typography.semibold, color: Colors.textLight },
  sortTextSelected: { color: Colors.citizen },
});

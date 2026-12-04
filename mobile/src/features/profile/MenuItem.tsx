import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

interface MenuItemProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  isDanger?: boolean;
  isBusy?: boolean;
}

/** One row of the profile menu. A row that is busy shows a spinner where its chevron was. */
export default function MenuItem({ icon, label, onPress, isDanger = false, isBusy = false }: MenuItemProps) {
  return (
    <TouchableOpacity
      style={[styles.item, isBusy && styles.busy]}
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityState={{ disabled: isBusy }}
    >
      <Ionicons name={icon} size={20} color={isDanger ? '#ef4444' : '#374151'} />
      <Text style={[styles.label, isDanger && styles.labelDanger]}>{label}</Text>
      {isBusy ? (
        <ActivityIndicator size="small" color="#9ca3af" />
      ) : (
        <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f9fafb',
  },
  busy: { opacity: 0.5 },
  label: { flex: 1, fontSize: 15, color: '#111827' },
  labelDanger: { color: '#ef4444' },
});

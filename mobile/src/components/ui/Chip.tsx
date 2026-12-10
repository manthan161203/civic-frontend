/**
 * A filter or choice chip: a pill that can be selected (docs/DESIGN-SYSTEM.md, section 5).
 *
 * - `filter` (the map and feed filters): white with a soft shadow, ink when selected;
 * - `choice` (a category in the report form): white with a border, primary-soft when selected.
 *
 * An optional coloured dot names a status beside the label, never instead of it.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../../lib/haptics';
import { useTheme } from '../../theme';
import Icon, { type IconName } from './Icon';

interface ChipProps {
  label: string;
  isSelected?: boolean;
  onPress?: () => void;
  variant?: 'filter' | 'choice';
  /** A status colour shown as a dot before the label. */
  dotColor?: string;
  icon?: IconName;
  accessibilityLabel?: string;
}

const CHIP_HEIGHT = 36;
const TOUCH_SLOP = 6;

export default function Chip({
  label,
  isSelected = false,
  onPress,
  variant = 'filter',
  dotColor,
  icon,
  accessibilityLabel,
}: ChipProps) {
  const theme = useTheme();
  const { colors } = theme;
  const isFilter = variant === 'filter';
  const background = isSelected ? (isFilter ? colors.ink : colors['primary-soft']) : colors.surface;
  const ink = isSelected ? (isFilter ? colors.surface : colors.primary) : colors['ink-muted'];
  const border = isSelected ? (isFilter ? colors.ink : colors.primary) : colors.border;

  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      hitSlop={TOUCH_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: background, borderColor: border, borderRadius: theme.radius.full },
        isFilter && !isSelected ? theme.elevation[1] : null,
        pressed && styles.pressed,
      ]}
    >
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      {icon ? <Icon name={icon} size={16} color={ink} /> : null}
      <Text style={[theme.type.label, { color: ink }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: CHIP_HEIGHT,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  pressed: { opacity: 0.8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});

/**
 * Two to four views of one thing ("My issues" / "Following", "This week" / "All time"): a row
 * of segments on a soft track, the selected one raised in white. Tapping is the only way to
 * switch; swiping is never required (docs/DESIGN-SYSTEM.md, section 5).
 */

import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '../../lib/haptics';
import { useTheme } from '../../theme';

export interface Segment<Key extends string> {
  key: Key;
  label: string;
}

interface SegmentedControlProps<Key extends string> {
  segments: readonly Segment<Key>[];
  value: Key;
  onChange: (key: Key) => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export default function SegmentedControl<Key extends string>({
  segments,
  value,
  onChange,
  style,
  accessibilityLabel,
}: SegmentedControlProps<Key>) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View
      style={[styles.track, { backgroundColor: colors['neutral-soft'], borderRadius: theme.radius.full }, style]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {segments.map((segment) => {
        const isSelected = segment.key === value;
        return (
          <Pressable
            key={segment.key}
            onPress={() => {
              if (isSelected) return;
              haptics.selection();
              onChange(segment.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.segment,
              { borderRadius: theme.radius.full },
              isSelected && [{ backgroundColor: colors.surface }, theme.elevation[1]],
            ]}
          >
            <Text
              style={[theme.type.label, { color: isSelected ? colors.ink : colors['ink-muted'] }]}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
});

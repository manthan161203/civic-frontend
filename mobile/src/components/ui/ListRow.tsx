/**
 * One row of a list or a settings card: a leading visual, a title, a line under it, and a
 * trailing value or chevron (docs/DESIGN-SYSTEM.md, section 5). 56 dp tall at least, read out as
 * one sentence. Rows inside one card are separated by a hairline (`hasDivider`).
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../theme';
import Icon, { type IconName } from './Icon';
import IconTile, { type TileTone } from './IconTile';

interface ListRowProps {
  title: string;
  subtitle?: string | null;
  icon?: IconName;
  iconTone?: TileTone;
  /** Any leading visual instead of an icon tile: an avatar, a status dot. */
  leading?: ReactNode;
  /** A value or a control at the end of the row. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** A chevron at the end, for rows that open another screen. On by default with `onPress`. */
  hasChevron?: boolean;
  hasDivider?: boolean;
  /** The title in the danger colour (Sign out, Delete). */
  isDestructive?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

export default function ListRow({
  title,
  subtitle,
  icon,
  iconTone = 'neutral',
  leading,
  trailing,
  onPress,
  hasChevron = Boolean(onPress),
  hasDivider = false,
  isDestructive = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ListRowProps) {
  const theme = useTheme();
  const { colors } = theme;
  const body = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} tone={isDestructive ? 'danger' : iconTone} size={38} /> : null)}
      <View style={styles.text}>
        <Text
          style={[theme.type.body, theme.fonts.semibold, { color: isDestructive ? colors.danger : colors.ink }]}
          numberOfLines={2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {hasChevron ? <Icon name="chevron-right" size={18} color={colors['ink-subtle']} /> : null}
    </>
  );
  const rowStyle = [
    styles.row,
    hasDivider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
    style,
  ];
  const label = accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title);

  if (!onPress) {
    return (
      <View style={rowStyle} accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && { backgroundColor: colors['surface-alt'] }]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14 },
  text: { flex: 1, gap: 2, minWidth: 0 },
});

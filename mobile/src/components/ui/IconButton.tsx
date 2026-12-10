/**
 * A square, rounded button holding one icon. It always has an accessible label, because the
 * icon alone says nothing to a screen reader (docs/DESIGN-SYSTEM.md, section 6).
 *
 * - `glass` sits on the brand gradient or a photo (translucent white, white icon);
 * - `surface` is white with a border; `soft` is the canvas grey; `plain` has no fill.
 */

import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme, withAlpha } from '../../theme';
import Icon, { type IconName } from './Icon';

const GLASS_ALPHA = 0.18;
const FROSTED_ALPHA = 0.92;

interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress?: () => void;
  variant?: 'glass' | 'frosted' | 'surface' | 'soft' | 'plain';
  /** The visible square; the touch target is never under 48. */
  size?: number;
  iconSize?: number;
  /** A count in a saffron dot (unread notifications); hidden at 0. */
  badgeCount?: number;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TOUCH_TARGET = 48;
const MAX_BADGE = 99;

export default function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'surface',
  size = 44,
  iconSize = 20,
  badgeCount = 0,
  accessibilityHint,
  disabled = false,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const { colors } = theme;
  const looks = {
    glass: { backgroundColor: withAlpha(colors['on-primary'], GLASS_ALPHA), ink: colors['on-primary'], border: undefined },
    frosted: { backgroundColor: withAlpha(colors.surface, FROSTED_ALPHA), ink: colors.ink, border: undefined },
    surface: { backgroundColor: colors.surface, ink: colors.ink, border: colors.border },
    soft: { backgroundColor: colors['neutral-soft'], ink: colors.ink, border: undefined },
    plain: { backgroundColor: 'transparent', ink: colors['ink-muted'], border: undefined },
  } as const;
  const look = looks[variant];
  const slop = Math.max(0, (TOUCH_TARGET - size) / 2);
  const label = badgeCount > 0 ? `${accessibilityLabel}, ${badgeCount} new` : accessibilityLabel;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: theme.radius.sm + 2,
          backgroundColor: look.backgroundColor,
          borderColor: look.border ?? 'transparent',
          borderWidth: look.border ? StyleSheet.hairlineWidth : 0,
        },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={look.ink} />
      {badgeCount > 0 ? (
        <View style={[styles.badge, { backgroundColor: colors.saffron, borderRadius: theme.radius.full }]}>
          <Text style={[theme.type.caption, theme.fonts.extrabold, styles.badgeText, { color: colors['on-saffron'] }]}>
            {badgeCount > MAX_BADGE ? `${MAX_BADGE}+` : badgeCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12 },
});

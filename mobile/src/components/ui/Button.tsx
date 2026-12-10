/**
 * The one button (docs/DESIGN-SYSTEM.md, section 5): a pill, 48 dp tall at least, that shrinks a
 * little on a stiff spring when pressed (reduced motion: no movement).
 *
 * - `primary` sits on the brand gradient; one per screen.
 * - `secondary` is white with a border; `ghost` is text only; `dark` is ink (secondary actions
 *   on a light card, as in the map sheet); `saffron` is the civic action (Report, rewards).
 * - `danger` and `success` are solid; `danger-soft` is the quiet "Delete account".
 *
 * While loading, the label is replaced by a spinner and `loadingText`, the width holds, and the
 * button reports itself busy. `outline` is the old name for `secondary`, kept for screens that
 * have not moved yet.
 */

import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { PRESSED_SCALE, springConfig } from '../../lib/motion';
import { useTheme, type Theme } from '../../theme';
import Icon, { type IconName } from './Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS_SPRING = springConfig('effectsFast');
const SPINNER_TURN_MS = 1000;
const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'dark'
  | 'saffron'
  | 'danger'
  | 'danger-soft'
  | 'success';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  children: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  /** An icon before the label. */
  icon?: IconName;
  /** An icon after the label ("Send code →"). */
  trailingIcon?: IconName;
  /** Stretches to the width of its parent. */
  isFullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

interface VariantLook {
  background: string;
  border?: string;
  ink: string;
  isGradient?: boolean;
}

function lookFor(variant: ButtonVariant, theme: Theme): VariantLook {
  const { colors } = theme;
  switch (variant) {
    case 'primary':
      return { background: colors.primary, ink: colors['on-primary'], isGradient: true };
    case 'secondary':
    case 'outline':
      return { background: colors.surface, border: colors.border, ink: colors.ink };
    case 'ghost':
      return { background: 'transparent', ink: colors.primary };
    case 'dark':
      return { background: colors.ink, ink: colors.surface };
    case 'saffron':
      return { background: colors.saffron, ink: colors['on-saffron'] };
    case 'danger':
      return { background: colors.danger, ink: colors['on-solid'] };
    case 'danger-soft':
      return { background: colors['danger-soft'], border: colors['danger-soft'], ink: colors.danger };
    case 'success':
      return { background: colors.success, ink: colors['on-solid'] };
  }
}

const HEIGHTS: Record<ButtonSize, number> = { sm: 40, md: 48, lg: 54 };

function Spinner({ color }: { color: string }) {
  const rotation = useSharedValue(0);
  const isReducedMotion = useReducedMotion();
  useEffect(() => {
    if (isReducedMotion) return undefined;
    rotation.set(withRepeat(withTiming(360, { duration: SPINNER_TURN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(rotation);
  }, [isReducedMotion, rotation]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  return (
    <Animated.View style={spin}>
      <Icon name="loader" size={18} color={color} strokeWidth={2.4} />
    </Animated.View>
  );
}

export default function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText = 'Please wait…',
  disabled = false,
  icon,
  trailingIcon,
  isFullWidth = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const look = lookFor(variant, theme);
  const isDisabled = disabled || isLoading;
  const height = HEIGHTS[size];
  const textStyle = size === 'sm' ? theme.type.label : theme.type.body;
  const label = isLoading ? loadingText : children;

  const content = (
    <View style={styles.content}>
      {isLoading ? <Spinner color={look.ink} /> : icon ? <Icon name={icon} size={18} color={look.ink} /> : null}
      {typeof label === 'string' ? (
        <Text style={[textStyle, theme.fonts.bold, { color: look.ink }]} numberOfLines={1}>
          {label}
        </Text>
      ) : (
        label
      )}
      {!isLoading && trailingIcon ? <Icon name={trailingIcon} size={18} color={look.ink} /> : null}
    </View>
  );

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (typeof children === 'string' ? children : undefined)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      testID={testID}
      onPressIn={() => scale.set(withSpring(PRESSED_SCALE, PRESS_SPRING))}
      onPressOut={() => scale.set(withSpring(1, PRESS_SPRING))}
      // A small button keeps a 48 dp target around it.
      hitSlop={size === 'sm' ? (48 - height) / 2 : undefined}
      style={[
        styles.base,
        {
          minHeight: height,
          borderRadius: theme.radius.full,
          backgroundColor: look.isGradient ? undefined : look.background,
          borderColor: look.border ?? 'transparent',
          borderWidth: look.border ? 1 : 0,
          paddingHorizontal: size === 'sm' ? 14 : 20,
        },
        look.isGradient && !isDisabled ? theme.elevation[1] : null,
        isFullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
        pressStyle,
      ]}
    >
      {look.isGradient ? (
        <LinearGradient
          // Only the two blue stops: white text on the sky end is below 3:1.
          colors={[theme.brandGradient[0], theme.brandGradient[1]]}
          start={GRADIENT_START}
          end={GRADIENT_END}
          style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.full }]}
        />
      ) : null}
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
});

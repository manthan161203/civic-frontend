/**
 * A white card on the canvas: border, rounded corners, elevation 1 (docs/DESIGN-SYSTEM.md,
 * section 5). With `onPress` it is a button that shrinks a little when pressed. Never a
 * coloured left border: a card says what it is in words and an icon tile.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PRESSED_SCALE, springConfig } from '../../lib/motion';
import { useTheme } from '../../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS_SPRING = springConfig('effectsFast');

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  /** Inner padding; 16 by default, 0 for a card that starts with a photo. */
  padding?: number;
  /** `raised` floats over a gradient header with a deeper shadow; `flat` has none. */
  elevation?: 'flat' | 'default' | 'raised';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export default function Card({
  children,
  onPress,
  padding = 16,
  elevation = 'default',
  style,
  accessibilityLabel,
  accessibilityHint,
}: CardProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const shadow = elevation === 'raised' ? theme.elevation[2] : elevation === 'default' ? theme.elevation[1] : null;
  const cardStyle = [
    styles.card,
    {
      padding,
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: elevation === 'raised' ? theme.radius.xl : theme.radius.lg,
      borderWidth: elevation === 'raised' ? 0 : StyleSheet.hairlineWidth,
    },
    shadow,
    style,
  ];

  if (!onPress) return <View style={cardStyle}>{children}</View>;
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => scale.set(withSpring(PRESSED_SCALE, PRESS_SPRING))}
      onPressOut={() => scale.set(withSpring(1, PRESS_SPRING))}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={[cardStyle, pressStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
});

/**
 * The blue-to-sky brand gradient at 135 degrees, with the soft saffron glow in its top right
 * corner that the mockups put behind the home, profile and sign-in headers. Used sparingly: the
 * hero of a screen and the primary button, nothing else (docs/DESIGN-SYSTEM.md, section 1).
 *
 * Text on it is `on-primary` and sits on the blue end; white on the sky end is below 3:1.
 */

import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../../theme';

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };
const GLOW_OPACITY = 0.4;

interface BrandGradientProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** The saffron glow in the top right corner. */
  hasGlow?: boolean;
  /** The saffron gradient instead of the brand one (the points card). */
  tone?: 'brand' | 'saffron';
}

export default function BrandGradient({ children, style, hasGlow = true, tone = 'brand' }: BrandGradientProps) {
  const theme = useTheme();
  const stops = tone === 'saffron' ? theme.saffronGradient : theme.brandGradient;
  const glowColor = tone === 'saffron' ? theme.colors['on-primary'] : theme.colors.saffron;
  // One id per gradient: on the web every SVG shares the page, and React's ids hold colons.
  const glowId = `glow-${useId().replace(/:/g, '')}`;
  return (
    <LinearGradient colors={stops} start={GRADIENT_START} end={GRADIENT_END} style={style}>
      {hasGlow ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id={glowId} cx="100%" cy="0%" rx="70%" ry="80%">
                <Stop offset="0" stopColor={glowColor} stopOpacity={GLOW_OPACITY} />
                <Stop offset="1" stopColor={glowColor} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowId})`} />
          </Svg>
        </View>
      ) : null}
      {children}
    </LinearGradient>
  );
}

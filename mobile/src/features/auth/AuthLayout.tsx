/**
 * The frame every sign-in and account screen shares (Mobile-Login mockup): the brand gradient
 * hero with the Civic Seva mark, then a white sheet with rounded top corners that holds the
 * heading and the form. The whole page scrolls above the keyboard, and the form is no wider
 * than a phone on a large screen.
 */

import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { spring } from '@civic/ui-tokens';

import BrandGradient from '../../components/ui/BrandGradient';
import IconButton from '../../components/ui/IconButton';
import { useT } from '../../i18n';
import { enterFadeUp } from '../../lib/motion';
import { useStatusBarStyle } from '../../lib/useStatusBarStyle';
import { useTheme, withAlpha } from '../../theme';
import BrandMark from './BrandMark';

// The mark settles in on a spatial spring, then the sheet rises in (docs/DESIGN-SYSTEM.md).
const MARK_ENTERING = ZoomIn.springify()
  .stiffness(spring.spatialDefault.stiffness)
  .damping(spring.spatialDefault.damping)
  .mass(spring.spatialDefault.mass)
  .reduceMotion(ReduceMotion.System);
const SHEET_ENTERING = enterFadeUp.delay(150);
// Native only: on web Reanimated left the animated views absolutely positioned, so the logo
// vanished and the footer slid under the form.
const IS_ENTERING_ANIMATED = Platform.OS !== 'web';

/** Space kept between the focused field and the keyboard. */
const KEYBOARD_GAP = 24;

const HERO_HEIGHT = { large: 300, compact: 190 } as const;
const SHEET_OVERLAP = 32;
const SHEET_RADIUS = 30;
const GRID_SIZE = 32;
const GRID_LINE_ALPHA = 0.08;
const FORM_MAX_WIDTH = 480;

interface AuthLayoutProps {
  title?: string;
  subtitle?: string;
  /** Shows a back button on the hero. */
  onBack?: () => void;
  backLabel?: string;
  /** The tall hero with a line under the mark, for the first sign-in screen. */
  isIntro?: boolean;
  /** A line under the mark on the intro hero. */
  tagline?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** The faint street grid behind the hero, as in the mockup. */
function HeroGrid() {
  const theme = useTheme();
  const line = withAlpha(theme.colors['on-primary'], GRID_LINE_ALPHA);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="auth-grid" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <Path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" stroke={line} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#auth-grid)" />
      </Svg>
    </View>
  );
}

export default function AuthLayout({
  title,
  subtitle,
  onBack,
  backLabel,
  isIntro = false,
  tagline,
  children,
  footer,
}: AuthLayoutProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  useStatusBarStyle('light');
  const heroHeight = (isIntro ? HERO_HEIGHT.large : HERO_HEIGHT.compact) + insets.top;

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.surface }]}>
      {/* The focused field scrolls above the keyboard on Android too (keyboard-controller). */}
      <KeyboardAwareScrollView
        bottomOffset={KEYBOARD_GAP}
        style={{ backgroundColor: theme.colors.surface }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BrandGradient style={[styles.hero, { minHeight: heroHeight, paddingTop: insets.top + 16 }]}>
          <HeroGrid />
          <View style={styles.heroInner}>
            {onBack ? (
              <IconButton icon="arrow-left" accessibilityLabel={backLabel ?? t('common.actions.back')} onPress={onBack} variant="glass" size={42} />
            ) : null}
            <Animated.View entering={IS_ENTERING_ANIMATED && isIntro ? MARK_ENTERING : undefined} style={styles.mark}>
              <BrandMark />
              {tagline ? (
                <Text style={[theme.type.body, theme.fonts.medium, { color: theme.colors['on-primary'] }]}>{tagline}</Text>
              ) : null}
            </Animated.View>
          </View>
        </BrandGradient>

        <Animated.View
          entering={IS_ENTERING_ANIMATED ? SHEET_ENTERING : undefined}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: insets.bottom + 24,
            },
          ]}
        >
          <View style={styles.form}>
            {title ? (
              <Text
                style={[
                  isIntro ? theme.type.display : theme.type.title,
                  theme.fonts.extrabold,
                  styles.title,
                  { color: theme.colors.ink },
                ]}
                accessibilityRole="header"
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>{subtitle}</Text> : null}
            {children}
            {footer}
          </View>
        </Animated.View>
      </KeyboardAwareScrollView>
      {/* The hero scrolls with the form (by hand, or when the keyboard opens), and Android draws
          edge to edge, so without this strip the logo slid under a see-through status bar. */}
      <View style={[styles.statusBarStrip, { height: insets.top }]} pointerEvents="none">
        <BrandGradient hasGlow={false} style={styles.fill} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  statusBarStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
  scroll: { flexGrow: 1 },
  hero: { paddingHorizontal: 24, paddingBottom: SHEET_OVERLAP + 20, overflow: 'hidden' },
  heroInner: { gap: 20, width: '100%', maxWidth: FORM_MAX_WIDTH, alignSelf: 'center' },
  mark: { gap: 10 },
  sheet: { flexGrow: 1, marginTop: -SHEET_OVERLAP, paddingHorizontal: 24, paddingTop: 28 },
  form: { gap: 16, width: '100%', maxWidth: FORM_MAX_WIDTH, alignSelf: 'center' },
  title: { letterSpacing: -0.6 },
});

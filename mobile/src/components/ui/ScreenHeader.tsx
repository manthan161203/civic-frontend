/**
 * The top of a screen, below the status bar (it applies the safe-area inset itself):
 *
 * - `plain`: a large title on the canvas, with actions on the right (Rewards, Alerts);
 * - `surface`: a white bar with a hairline under it and a centred title, for flows with a close
 *   or back button (Report, a worker's day);
 * - `brand`: the gradient hero with the saffron glow (Home, Profile). `overlap` leaves room at
 *   the bottom for a raised card that pulls itself up over the gradient.
 *
 * Anything passed as children sits under the title inside the header (a ward chip, a stepper).
 */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../../i18n';
import { useTheme } from '../../theme';
import BrandGradient from './BrandGradient';
import IconButton from './IconButton';

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string | null;
  /** A small line above the title ("Good morning"). */
  eyebrow?: string | null;
  variant?: 'plain' | 'surface' | 'brand';
  /** Shows a back button (or a close button with `backIcon="close"`). */
  onBack?: () => void;
  backIcon?: 'back' | 'close';
  backLabel?: string;
  /** Something before the title: an avatar. */
  leading?: ReactNode;
  /** Buttons on the right: IconButtons, a text link. */
  right?: ReactNode;
  children?: ReactNode;
  /** Extra room under a brand header for a card that overlaps it. */
  overlap?: number;
  style?: StyleProp<ViewStyle>;
}

export default function ScreenHeader({
  title,
  subtitle,
  eyebrow,
  variant = 'plain',
  onBack,
  backIcon = 'back',
  backLabel,
  leading,
  right,
  children,
  overlap = 0,
  style,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { colors } = theme;
  const isBrand = variant === 'brand';
  const isCentred = variant === 'surface';
  const ink = isBrand ? colors['on-primary'] : colors.ink;
  const mutedInk = isBrand ? colors['on-primary'] : colors['ink-subtle'];

  const back = onBack ? (
    <IconButton
      icon={backIcon === 'close' ? 'close' : 'arrow-left'}
      accessibilityLabel={backLabel ?? (backIcon === 'close' ? t('common.actions.close') : t('common.actions.back'))}
      onPress={onBack}
      variant={isBrand ? 'glass' : 'soft'}
      size={42}
    />
  ) : null;

  const titleBlock = (
    <View style={[styles.titles, isCentred && styles.centred]}>
      {eyebrow ? <Text style={[theme.type.caption, styles.eyebrow, { color: mutedInk }]}>{eyebrow}</Text> : null}
      {title ? (
        <Text
          style={[
            isCentred ? [theme.type.heading, theme.fonts.bold] : [theme.type.title, theme.fonts.extrabold],
            styles.title,
            { color: ink },
            isCentred && styles.centredText,
          ]}
          accessibilityRole="header"
          numberOfLines={2}
        >
          {title}
        </Text>
      ) : null}
      {subtitle ? (
        <Text style={[theme.type.caption, { color: mutedInk }, isCentred && styles.centredText]} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  const content = (
    <>
      <View style={styles.row}>
        {back}
        {leading}
        {titleBlock}
        {right ? <View style={styles.right}>{right}</View> : isCentred && back ? <View style={styles.spacer} /> : null}
      </View>
      {children}
    </>
  );

  const padding = { paddingTop: insets.top + 12, paddingBottom: 16 + overlap };

  if (isBrand) {
    return (
      <BrandGradient style={[styles.header, padding, style]}>
        {content}
      </BrandGradient>
    );
  }
  return (
    <View
      style={[
        styles.header,
        padding,
        variant === 'surface' && {
          backgroundColor: colors.surface,
          borderBottomColor: colors.divider,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titles: { flex: 1, gap: 2, minWidth: 0 },
  centred: { alignItems: 'center' },
  centredText: { textAlign: 'center' },
  eyebrow: { opacity: 0.9 },
  title: { letterSpacing: -0.4 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spacer: { width: 42 },
});

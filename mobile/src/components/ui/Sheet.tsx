/**
 * The bottom sheet (docs/DESIGN-SYSTEM.md, section 5): rises from the bottom on the spatial
 * spring over a backdrop that fades in, with a grab handle, a title and a close button. It
 * closes with the button, a tap on the backdrop or the back gesture; nothing needs dragging
 * (WCAG 2.5.7). Under reduced motion it appears without moving.
 *
 * `footer` stays pinned under the content (the submit button); the content scrolls when it is
 * taller than the screen allows.
 *
 * The keyboard: react-native-keyboard-controller lifts the whole sheet above it (padding on
 * Android too, where React Native's own avoider did nothing inside a Modal under edge-to-edge),
 * and the content scrolls the focused field into view. On the web both are plain views.
 *
 * Toasts: the Modal is its own window above the app, so the root toast would be drawn under
 * it. The sheet mounts its own toast host; only the newest host draws (src/components/Toast).
 */

import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { duration } from '@civic/ui-tokens';

import Toast from '../Toast';
import { springConfig } from '../../lib/motion';
import { useT } from '../../i18n';
import { useTheme, withAlpha } from '../../theme';
import IconButton from './IconButton';

const BACKDROP_ALPHA = 0.45;
const MAX_HEIGHT_RATIO = '88%';
/** Space kept between the focused field and the keyboard, so the field's border shows. */
const KEYBOARD_GAP = 16;
const spatial = springConfig('spatialDefault');
const sheetEntering = SlideInDown.springify()
  .stiffness(spatial.stiffness)
  .damping(spatial.damping)
  .mass(spatial.mass)
  .reduceMotion(ReduceMotion.System);
const backdropEntering = FadeIn.duration(duration.medium2).reduceMotion(ReduceMotion.System);

interface SheetProps {
  isVisible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Wrap the content in a ScrollView; off for content that scrolls itself (a list). */
  isScrollable?: boolean;
  /** Always as tall as the sheet may be (a search with a long list), not as tall as the content. */
  isFullHeight?: boolean;
}

export default function Sheet({
  isVisible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  isScrollable = true,
  isFullHeight = false,
}: SheetProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { colors } = theme;

  return (
    <Modal visible={isVisible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.overlay} behavior="padding">
        <Animated.View
          entering={backdropEntering}
          style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(colors.ink, BACKDROP_ALPHA) }]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.actions.close')} />
        </Animated.View>
        <Animated.View
          entering={sheetEntering}
          style={[
            styles.sheet,
            isFullHeight && styles.fullHeight,
            theme.elevation[3],
            {
              backgroundColor: colors['surface-raised'],
              borderTopLeftRadius: theme.radius.xl + 4,
              borderTopRightRadius: theme.radius.xl + 4,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
          accessibilityViewIsModal
        >
          <View style={[styles.handle, { backgroundColor: colors.border, borderRadius: theme.radius.full }]} />
          {title ? (
            <View style={styles.header}>
              <View style={styles.titles}>
                <Text style={[theme.type.title, { color: colors.ink }]} accessibilityRole="header">
                  {title}
                </Text>
                {subtitle ? <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{subtitle}</Text> : null}
              </View>
              <IconButton icon="close" accessibilityLabel={t('common.actions.close')} onPress={onClose} variant="soft" size={40} />
            </View>
          ) : null}
          {isScrollable ? (
            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bottomOffset={KEYBOARD_GAP}
            >
              {children}
            </KeyboardAwareScrollView>
          ) : (
            <View style={[styles.scroll, styles.content, isFullHeight && styles.fill]}>{children}</View>
          )}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
      {isVisible ? <Toast /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: MAX_HEIGHT_RATIO, paddingTop: 10 },
  fullHeight: { height: MAX_HEIGHT_RATIO },
  fill: { flex: 1 },
  handle: { alignSelf: 'center', width: 40, height: 5, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingVertical: 8 },
  titles: { flex: 1, gap: 2 },
  scroll: { flexShrink: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 12 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
});

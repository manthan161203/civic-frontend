import React, { useEffect, useId, useSyncExternalStore } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { duration, easing } from '@civic/ui-tokens';
import { bezier, exitFade } from '../lib/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiStore } from '../store/uiStore';
import { useTheme } from '../theme';
import { haptics } from '../lib/haptics';
import Icon from './ui/Icon';
import IconTile from './ui/IconTile';
import { useT } from '../i18n';

/**
 * Transient messages.
 *
 * Three things were wrong with the previous version:
 *
 *  1. **Pinned at `bottom: 20`**, so on any device with a tab bar it appeared
 *     behind the tabs. It now sits at the top, under the status bar, clear of
 *     the floating tab bar and of any sticky action bar (docs/DESIGN-SYSTEM.md,
 *     section 4).
 *  2. **No icon and no dismiss.** A success and an error were the same shape in
 *     different colours, which is unreadable to anyone with a colour-vision
 *     deficiency and unreadable to everyone in bright sun.
 *  3. **Unbounded.** Every queued toast rendered at once; a form that failed
 *     validation on four fields stacked four overlapping banners.
 */

/*
 * Toast hosts. The root layout mounts one; every sheet (a React Native Modal, drawn in its own
 * window above the whole app) mounts another inside itself, because a toast drawn by the root
 * sits underneath an open sheet: an error raised while a sheet was open was never seen. Only the
 * newest mounted host draws, so a toast appears once, above whatever is on top.
 */
const hostStack = [];
const hostListeners = new Set();

function subscribeToHosts(listener) {
  hostListeners.add(listener);
  return () => hostListeners.delete(listener);
}

const getTopHost = () => hostStack[hostStack.length - 1] ?? null;

function setHostMounted(hostId, isMounted) {
  const index = hostStack.indexOf(hostId);
  if (index !== -1) hostStack.splice(index, 1);
  if (isMounted) hostStack.push(hostId);
  for (const listener of hostListeners) listener();
}

/** Toasts whose haptic has played, so moving to another host does not buzz twice. */
const announcedToastIds = new Set();

/** Above this many, the oldest are dropped rather than stacked. */
const MAX_VISIBLE = 3;

/** The gap between the status bar and the first toast. */
const TOP_GAP = 8;

const VARIANTS = {
  success: { tone: 'success', icon: 'check-circle' },
  error: { tone: 'danger', icon: 'alert-circle' },
  warning: { tone: 'warning', icon: 'alert-triangle' },
  info: { tone: 'info', icon: 'info' },
};

export default function Toast() {
  const { toasts, removeToast } = useUiStore();
  const insets = useSafeAreaInsets();
  const hostId = useId();
  const topHost = useSyncExternalStore(subscribeToHosts, getTopHost, getTopHost);

  useEffect(() => {
    setHostMounted(hostId, true);
    return () => setHostMounted(hostId, false);
  }, [hostId]);

  // Newest first, capped. Older ones are dropped rather than allowed to stack
  // off the top of the screen.
  const visible = toasts.slice(-MAX_VISIBLE);

  if (visible.length === 0 || topHost !== hostId) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        { top: insets.top + TOP_GAP },
      ]}
    >
      {visible.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
      ))}
    </View>
  );
}

const TOAST_DURATION_MS = 4000;
const MIN_TOAST_DURATION_MS = 2000;
const TOAST_SLIDE_PX = 12;

// Toasts sit at the top, so they slide down 12px into place (docs/DESIGN-SYSTEM.md, section 4).
const toastEntering = FadeInDown.duration(duration.short4)
  .easing(bezier(easing.emphasizedDecelerate))
  .withInitialValues({ opacity: 0, transform: [{ translateY: -TOAST_SLIDE_PX }] })
  .reduceMotion(ReduceMotion.System);

function ToastItem({ toast, onDismiss }) {
  const theme = useTheme();
  const t = useT();
  const variant = VARIANTS[toast.type] ?? VARIANTS.info;

  useEffect(() => {
    // A toast is an outcome the user did not directly trigger at this instant,
    // so it gets the notification haptic rather than an impact.
    //
    // This component is the *only* place a toast haptic fires. `notify.*` in
    // src/lib/notify.js deliberately does not, because a helper that buzzed and
    // then queued a toast that also buzzed produced a double pulse that reads as
    // a different, more urgent event than either one alone.
    //
    // `info` stays silent on purpose: neutral news is not worth interrupting a
    // thumb for, and haptics people do not want are haptics people switch off.
    if (!announcedToastIds.has(toast.id)) {
      announcedToastIds.add(toast.id);
      if (toast.type === 'error') haptics.error();
      else if (toast.type === 'success') haptics.success();
      else if (toast.type === 'warning') haptics.warning();
    }

    const timer = setTimeout(
      () => {
        announcedToastIds.delete(toast.id);
        onDismiss();
      },
      Math.max(MIN_TOAST_DURATION_MS, toast.duration || TOAST_DURATION_MS),
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      entering={toastEntering}
      exiting={exitFade}
      style={[
        styles.toast,
        theme.elevation[2],
        // A light surface with a coloured icon tile, rather than a saturated block with
        // white text: it stays legible in sunlight and does not rely on hue alone.
        { backgroundColor: theme.colors['surface-raised'], borderColor: theme.colors.border, borderRadius: theme.radius.lg },
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <IconTile icon={variant.icon} tone={variant.tone} size={34} />
      <Text style={[theme.type.label, theme.fonts.medium, styles.text, { color: theme.colors.ink }]} numberOfLines={3}>
        {toast.message}
      </Text>
      <Pressable
        onPress={onDismiss}
        hitSlop={12}
        style={styles.dismiss}
        accessibilityRole="button"
        accessibilityLabel={t('common.actions.dismiss')}
      >
        <Icon name="close" size={16} color={theme.colors['ink-subtle']} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1 },
  dismiss: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});

/**
 * Connectivity banner.
 *
 * Three states, in priority order:
 *
 *   offline    the device has no usable connection — nothing will succeed
 *   retrying   a request failed transiently and is being retried
 *   slow       a request has been running past SLOW_REQUEST_MS
 *
 * It reads the merged network state from `@/api/networkStatus`, which combines
 * what the OS reports about the radio with what the transport observes about
 * real requests.
 *
 * The previous version registered its own axios response interceptor and
 * inferred "offline" from any response-less error. Three problems with that:
 * it could not tell a dead network from a dead server; it stayed up until the
 * next *successful* request rather than until connectivity returned; and it
 * added a fresh pair of interceptors on every mount, so navigating back and
 * forth quietly stacked them up.
 */

import { useEffect, useRef } from 'react';
import { Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { springConfig } from '../lib/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useTheme, withAlpha } from '../theme';
import Icon from './ui/Icon';
import { useT } from '../i18n';

const HEIGHT = 34;
const RETRY_SPIN_MS = 900;

const RETRY_FILL_ALPHA = 0.22;

// The fill is a token role (danger, or the dark warning ink), so white text clears 4.5:1 on it.
const STATES = {
  offline: {
    icon: 'cloud-off',
    background: 'danger',
    textKey: 'common.network.offline',
  },
  retrying: {
    icon: 'refresh',
    background: 'warning',
    textKey: 'common.network.retrying',
  },
  slow: {
    icon: 'hourglass',
    background: 'warning-strong',
    textKey: 'common.network.slow',
  },
};

/**
 * @param {{ onRetry?: () => void }} props
 *   `onRetry` is optional. Pass it on screens that own a refetch, and the
 *   banner offers a manual retry once the device is back online.
 */
export default function OfflineBanner({ onRetry }) {
  const theme = useTheme();
  const t = useT();
  const { isOffline, isSlow, isRetrying } = useNetworkStatus();
  // The banner sat at `top: 0`, i.e. underneath the status bar. SDK 54
  // defaults Android to edge-to-edge, so this was wrong on both platforms.
  const insets = useSafeAreaInsets();

  const key = isOffline ? 'offline' : isRetrying ? 'retrying' : isSlow ? 'slow' : null;
  const visible = key !== null;

  const slide = useSharedValue(-HEIGHT);
  const rotation = useSharedValue(0);

  useEffect(() => {
    slide.set(withSpring(visible ? 0 : -(HEIGHT + insets.top), springConfig('spatialDefault')));
  }, [visible, slide, insets.top]);

  // Spin the refresh glyph only while actually retrying, so the animation means
  // something rather than being decoration.
  useEffect(() => {
    if (key !== 'retrying') {
      cancelAnimation(rotation);
      rotation.set(0);
      return undefined;
    }
    rotation.set(withRepeat(withTiming(360, { duration: RETRY_SPIN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(rotation);
  }, [key, rotation]);

  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value }] }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  // Keep the last known state during the slide-out, so the banner does not
  // change colour and wording on its way off screen.
  const lastKey = useRef(key);
  if (key) lastKey.current = key;
  const state = STATES[key ?? lastKey.current ?? 'offline'];

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors[state.background],
          paddingTop: insets.top,
          height: HEIGHT + insets.top,
        },
        slideStyle,
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Animated.View style={key === 'retrying' ? spinStyle : undefined}>
        <Icon name={state.icon} size={15} color={theme.colors['on-solid']} />
      </Animated.View>

      <Text style={[theme.type.caption, theme.fonts.semibold, styles.text, { color: theme.colors['on-solid'] }]} numberOfLines={1}>
        {t(state.textKey)}
      </Text>

      {/* Offering "retry" while offline would be a lie — the request cannot
          succeed. It appears only once connectivity is back. */}
      {onRetry && !isOffline && (
        <Pressable
          onPress={onRetry}
          hitSlop={12}
          style={[styles.retry, { backgroundColor: withAlpha(theme.colors['on-solid'], RETRY_FILL_ALPHA), borderRadius: theme.radius.full }]}
          accessibilityRole="button"
        >
          <Text style={[theme.type.caption, theme.fonts.bold, { color: theme.colors['on-solid'] }]}>{t('common.actions.retry')}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEIGHT,
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  text: { flexShrink: 1 },
  retry: { paddingHorizontal: 12, paddingVertical: 4 },
});

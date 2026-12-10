/**
 * The failure state, with a way out of it.
 *
 * `(citizen)/map.jsx` was the **only** screen in the app with a retry button.
 * Everywhere else a failed load either raised a blocking `Alert.alert` (87 call
 * sites across 15 files) or was swallowed into `console.warn` and rendered as
 * an empty list — so "the request failed" and "there is nothing here" looked
 * identical, and neither offered a way to try again.
 *
 * This is that map screen's pattern, made shared and taught two things it did
 * not know:
 *
 *  - **Offline is not an error.** If the device has no connection, saying
 *    "something went wrong" is wrong and "Try again" is a lie. It says so, and
 *    offers retry only once connectivity is back.
 *  - **403 is not a malfunction.** A worker opening a task outside their
 *    assignment gets a plain explanation, not a red alarm.
 */

import { View, Text, Pressable, StyleSheet } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useTheme } from '../theme';
import { toApiError } from '@civic/api-client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import haptics from '../lib/haptics';

/**
 * @param {{ error: unknown, onRetry?: () => void, compact?: boolean,
 *           accent?: string }} props  `accent` defaults to the theme's primary colour.
 */
export default function ErrorState({ error, onRetry, compact = false, accent }) {
  const theme = useTheme();
  const { colors } = theme;
  const { isOffline } = useNetworkStatus();
  const apiError = toApiError(error);

  const forbidden = apiError.kind === 'forbidden';
  // The transport's own classification, or the radio — either is enough to know
  // that retrying right now cannot work.
  const offline = isOffline || apiError.kind === 'network';

  const { icon, title, message, tone } = forbidden
    ? {
        icon: 'lock-closed-outline',
        title: 'Not available to you',
        message: 'This belongs to someone else, or to another area.',
        tone: colors['ink-muted'],
      }
    : offline
      ? {
          icon: 'cloud-offline-outline',
          title: "You're offline",
          message: 'This will load as soon as you have a connection.',
          tone: colors.warning,
        }
      : {
          icon: 'alert-circle-outline',
          title: 'Could not load this',
          message: apiError.message,
          tone: colors.danger,
        };

  // Retry is offered only when it could plausibly succeed. A retry button on a
  // 403, or while the radio is down, teaches people the button does nothing.
  const canRetry = Boolean(onRetry) && !forbidden && !offline;

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <Ionicons name={icon} size={compact ? 32 : 44} color={tone} />
      <Text style={[theme.type.title, styles.title, { color: colors.ink }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[theme.type.body, styles.message, { color: colors['ink-muted'] }]}>{message}</Text>

      {canRetry && (
        <Pressable
          style={[styles.retry, { backgroundColor: accent ?? colors.primary, borderRadius: theme.radius.lg }]}
          onPress={() => {
            haptics.tap();
            onRetry();
          }}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Ionicons name="refresh" size={16} color={colors['on-primary']} />
          <Text style={[theme.type.label, styles.retryText, { color: colors['on-primary'] }]}>Try again</Text>
        </Pressable>
      )}

      {/* The header that lets someone quote a failure to whoever runs the
          backend. ApiError carries it from the X-Request-ID response header. */}
      {apiError.requestId && !offline && (
        <Text style={[theme.type.caption, styles.reference, { color: colors['ink-subtle'] }]}>
          Reference {apiError.requestId}
        </Text>
      )}
    </View>
  );
}

/**
 * "Nothing here" — deliberately a different component from the one above, so a
 * screen cannot accidentally present a failure as an empty result.
 *
 * @param {{ icon?: string, title: string, message?: string,
 *           action?: { label: string, onPress: () => void }, accent?: string }} props
 */
export function EmptyState({ icon = 'file-tray-outline', title, message, action, accent }) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={44} color={colors['ink-subtle']} />
      <Text style={[theme.type.title, styles.title, { color: colors.ink }]}>{title}</Text>
      {message && <Text style={[theme.type.body, styles.message, { color: colors['ink-muted'] }]}>{message}</Text>}

      {action && (
        <Pressable
          style={[styles.retry, { backgroundColor: accent ?? colors.primary, borderRadius: theme.radius.lg }]}
          onPress={() => {
            haptics.tap();
            action.onPress();
          }}
          accessibilityRole="button"
        >
          <Text style={[theme.type.label, styles.retryText, { color: colors['on-primary'] }]}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
    gap: 8,
  },
  wrapCompact: { flex: 0, paddingVertical: 32 },
  title: { marginTop: 8, textAlign: 'center' },
  message: { textAlign: 'center', maxWidth: 300 },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 12,
    minHeight: 48,
  },
  retryText: { fontWeight: '700' },
  reference: { marginTop: 12 },
});

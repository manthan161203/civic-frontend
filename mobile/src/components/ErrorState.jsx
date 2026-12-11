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

import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { toApiError } from '@civic/api-client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { haptics } from '../lib/haptics';
import Button from './ui/Button';
import IconTile from './ui/IconTile';
import { useT } from '../i18n';

/**
 * @param {{ error: unknown, onRetry?: () => void, compact?: boolean }} props
 */
export default function ErrorState({ error, onRetry, compact = false }) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const { isOffline } = useNetworkStatus();
  const apiError = toApiError(error);

  const forbidden = apiError.kind === 'forbidden';
  // Offline means the device has no connection: the radio says so now, or it had none when
  // the request failed. A request that failed while the phone was online means the server
  // could not be reached, and calling that "offline" hid Retry when Retry was the way out.
  const offline = isOffline || apiError.isOffline;
  const unreachable = !offline && (apiError.kind === 'network' || apiError.kind === 'timeout');

  const { icon, title, message, tone } = forbidden
    ? {
        icon: 'lock',
        title: t('common.errors.forbiddenTitle'),
        message: t('common.errors.forbiddenBody'),
        tone: 'neutral',
      }
    : offline
      ? {
          icon: 'cloud-off',
          title: t('common.errors.offlineTitle'),
          message: t('common.errors.offlineBody'),
          tone: 'warning',
        }
      : unreachable
        ? {
            icon: 'cloud-off',
            title: t('common.errors.unreachableTitle'),
            message: t('common.errors.unreachableBody'),
            tone: 'warning',
          }
        : {
            icon: 'alert-circle',
            title: t('common.errors.loadFailedTitle'),
            message: apiError.message,
            tone: 'danger',
          };

  // Retry is offered only when it could plausibly succeed. A retry button on a
  // 403, or while the radio is down, teaches people the button does nothing.
  const canRetry = Boolean(onRetry) && !forbidden && !offline;

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <IconTile icon={icon} tone={tone} size={compact ? 52 : 64} />
      <Text style={[theme.type.heading, theme.fonts.bold, styles.centred, { color: colors.ink }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[theme.type.body, styles.centred, styles.message, { color: colors['ink-muted'] }]}>{message}</Text>

      {canRetry && (
        <Button
          icon="refresh"
          variant="secondary"
          style={styles.retry}
          onPress={() => {
            haptics.tap();
            onRetry();
          }}
          accessibilityLabel={t('common.actions.tryAgain')}
        >
          {t('common.actions.tryAgain')}
        </Button>
      )}

      {/* The header that lets someone quote a failure to whoever runs the
          backend. ApiError carries it from the X-Request-ID response header. */}
      {apiError.requestId && !offline && (
        <Text style={[theme.type.caption, styles.reference, { color: colors['ink-subtle'] }]}>
          {t('common.errors.reference', { requestId: apiError.requestId })}
        </Text>
      )}
    </View>
  );
}

/**
 * "Nothing here" lives in ui/EmptyState; it is re-exported here so the screens that import it
 * beside ErrorState keep one import line.
 */
export { default as EmptyState } from './ui/EmptyState';

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
    gap: 10,
  },
  wrapCompact: { flex: 0, paddingVertical: 32 },
  centred: { textAlign: 'center' },
  message: { maxWidth: 300 },
  retry: { marginTop: 8 },
  reference: { marginTop: 12 },
});

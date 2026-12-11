/**
 * Where a tapped push opens. The backend sends `issue_id`, `action_type` and `notification_id`
 * as string data with every push it builds.
 *
 * A worker's push about an issue opens their task screen and a citizen's the issue screen; the
 * old handler sent everyone to the citizen issue screen (C3). A push about no issue opens the
 * inbox. Admins do not use the app, so their pushes open nothing.
 */

import { ADMIN_ROLES } from '@civic/api-types';

import { useNotificationStore } from '../../store/notificationStore';
import { logger } from '../../utils/logger';

/** Issue screen sheets a push may open directly (`?action=` on `/issue/[id]`). */
const ISSUE_SCREEN_ACTIONS = new Set(['dispute', 'survey', 'complaint']);

type PushPayload = Record<string, unknown> | null | undefined;

const stringField = (data: PushPayload, key: string): string | null => {
  const value = data?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

/** The route a push opens for someone with `role`, or null when it opens nothing. */
export function buildPushRoute(data: PushPayload, role: string | null | undefined): string | null {
  if (!role || (ADMIN_ROLES as readonly string[]).includes(role)) return null;
  const isWorker = role === 'worker';
  const issueId = stringField(data, 'issue_id') ?? stringField(data, 'task_id');
  if (!issueId) return isWorker ? '/(worker)/notifications' : '/(citizen)/notifications';
  if (isWorker) return `/task/${encodeURIComponent(issueId)}`;
  const action = stringField(data, 'action_type');
  return action && ISSUE_SCREEN_ACTIONS.has(action)
    ? `/issue/${encodeURIComponent(issueId)}?action=${encodeURIComponent(action)}`
    : `/issue/${encodeURIComponent(issueId)}`;
}

/** One key per push, so the same tap reported by two libraries opens one screen. */
export function buildPushKey(data: PushPayload): string | null {
  if (!data || Object.keys(data).length === 0) return null;
  return stringField(data, 'notification_id') ?? JSON.stringify(data);
}

/**
 * A push was opened: mark its inbox entry read when it names one, then refresh the inbox, so
 * the bell and the alerts screen do not say "All caught up" about what just arrived.
 */
export async function markPushOpened(data: PushPayload): Promise<void> {
  const notificationId = stringField(data, 'notification_id');
  const store = useNotificationStore.getState();
  try {
    if (notificationId) await store.markOneRead(notificationId);
  } catch (error) {
    logger.warn('PushRouting', 'Could not mark the notification read', error);
  }
  await store.fetchNotifications();
}

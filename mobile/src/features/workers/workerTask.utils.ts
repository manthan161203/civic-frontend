/**
 * Small helpers the worker screens share: how old a task is, and the hand-off to the phone's
 * maps app for directions. A priority's tone comes from getPriorityTone in ui/Pill.
 */

import { Linking, Platform } from 'react-native';

import { t } from '../../i18n';

const DAY_MS = 86400000;

/**
 * "Today", "Yesterday" or "3d ago" in the current language; null without a date. Read while
 * drawing, so the screen that shows it redraws it when the language changes.
 */
export function formatTaskAge(dateString: string | null | undefined): string | null {
  if (!dateString) return null;
  const days = Math.floor((Date.now() - new Date(dateString).getTime()) / DAY_MS);
  if (days <= 0) return t('worker.taskAge.today');
  if (days === 1) return t('worker.taskAge.yesterday');
  return t('worker.taskAge.daysAgo', { count: days });
}

interface TaskPlace {
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  issue_type?: string | null;
}

export function hasTaskCoordinates(task: TaskPlace): boolean {
  return Boolean(task.latitude && task.longitude);
}

/** Opens the phone's maps app at the task, or Google Maps directions on the web. */
export function openTaskDirections(task: TaskPlace) {
  const lat = task.latitude;
  const lon = task.longitude;
  if (!lat || !lon) return;
  const label = encodeURIComponent(task.address || task.issue_type || t('worker.taskAge.directionsPlace'));
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  const url = Platform.select({
    ios: `maps:0,0?q=${label}@${lat},${lon}`,
    android: `geo:${lat},${lon}?q=${lat},${lon}(${label})`,
    default: webUrl,
  });
  Linking.canOpenURL(url).then((isSupported) => {
    Linking.openURL(isSupported ? url : webUrl);
  });
}

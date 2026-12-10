/**
 * Small helpers the worker screens share: how old a task is, and the hand-off to the phone's
 * maps app for directions. A priority's tone comes from getPriorityTone in ui/Pill.
 */

import { Linking, Platform } from 'react-native';

const DAY_MS = 86400000;

/** "Today", "Yesterday" or "3d ago"; null without a date. */
export function formatTaskAge(dateString: string | null | undefined): string | null {
  if (!dateString) return null;
  const days = Math.floor((Date.now() - new Date(dateString).getTime()) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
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
  const label = encodeURIComponent(task.address || task.issue_type || 'Issue Location');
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

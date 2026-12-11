/**
 * The device's Firebase Cloud Messaging token: the address the backend sends pushes to, through
 * firebase-admin.
 *
 * It used to come from expo-notifications' getDevicePushTokenAsync(), which on iOS returns the raw
 * APNs token. FCM rejects that, so no iPhone ever received a push. @react-native-firebase/messaging
 * returns a real FCM registration token on iOS and Android alike; expo-notifications still asks
 * for permission and shows notifications while the app is open.
 *
 * Firebase is a native module that Expo Go does not contain, so it is loaded only in a
 * development or store build; in Expo Go there is no token and push is simply off.
 */

import Constants, { ExecutionEnvironment } from 'expo-constants';

type FirebaseMessaging = typeof import('@react-native-firebase/messaging');

function loadFirebaseMessaging(): FirebaseMessaging | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  // Required here, not imported at the top: a top-level import would load the native module in
  // Expo Go too, and crash there.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@react-native-firebase/messaging') as FirebaseMessaging;
}

/** The FCM registration token, or null where Firebase is not available (Expo Go). */
export async function getPushToken(): Promise<string | null> {
  const firebaseMessaging = loadFirebaseMessaging();
  if (!firebaseMessaging) return null;
  return firebaseMessaging.getToken(firebaseMessaging.getMessaging());
}

/** Calls ``listener`` with each new token FCM issues; returns the unsubscribe function. */
export function onPushTokenRefresh(listener: (token: string) => void): () => void {
  const firebaseMessaging = loadFirebaseMessaging();
  if (!firebaseMessaging) return () => undefined;
  return firebaseMessaging.onTokenRefresh(firebaseMessaging.getMessaging(), listener);
}

/** The string data a push carries (`issue_id`, `action_type`, `notification_id`). */
export type PushData = Record<string, string>;

/** A push the user tapped while the app was in the background; returns the unsubscribe function. */
export function onPushOpened(listener: (data: PushData) => void): () => void {
  const firebaseMessaging = loadFirebaseMessaging();
  if (!firebaseMessaging) return () => undefined;
  return firebaseMessaging.onNotificationOpenedApp(firebaseMessaging.getMessaging(), (message) =>
    listener(toPushData(message.data)),
  );
}

/** The push whose tap started the app from closed, if one did. */
export async function getInitialPush(): Promise<PushData | null> {
  const firebaseMessaging = loadFirebaseMessaging();
  if (!firebaseMessaging) return null;
  const message = await firebaseMessaging.getInitialNotification(firebaseMessaging.getMessaging());
  return message ? toPushData(message.data) : null;
}

/** A push that arrived while the app was open; FCM does not show those by itself. */
export function onPushReceived(listener: (data: PushData, title: string | null) => void): () => void {
  const firebaseMessaging = loadFirebaseMessaging();
  if (!firebaseMessaging) return () => undefined;
  return firebaseMessaging.onMessage(firebaseMessaging.getMessaging(), (message) =>
    listener(toPushData(message.data), message.notification?.title ?? null),
  );
}

function toPushData(data: Record<string, unknown> | undefined): PushData {
  const pushData: PushData = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (typeof value === 'string') pushData[key] = value;
  }
  return pushData;
}

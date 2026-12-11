/**
 * The web build has no push token: push goes to the Android and iOS apps only, and
 * @react-native-firebase is native, so it is kept out of the web bundle entirely.
 */

export async function getPushToken(): Promise<string | null> {
  return null;
}

export function onPushTokenRefresh(_listener: (token: string) => void): () => void {
  return () => undefined;
}

export type PushData = Record<string, string>;

export function onPushOpened(_listener: (data: PushData) => void): () => void {
  return () => undefined;
}

export async function getInitialPush(): Promise<PushData | null> {
  return null;
}

export function onPushReceived(_listener: (data: PushData, title: string | null) => void): () => void {
  return () => undefined;
}

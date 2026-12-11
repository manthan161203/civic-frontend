// pushToken is split by platform (pushToken.native.ts, pushToken.web.ts); Metro picks the file,
// and TypeScript reads the types of the native one.
export {
  getInitialPush,
  getPushToken,
  onPushOpened,
  onPushReceived,
  onPushTokenRefresh,
} from './pushToken.native';
export type { PushData } from './pushToken.native';

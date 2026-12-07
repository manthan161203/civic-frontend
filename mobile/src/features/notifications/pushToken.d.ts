// pushToken is split by platform (pushToken.native.ts, pushToken.web.ts); Metro picks the file,
// and TypeScript reads the types of the native one.
export { getPushToken, onPushTokenRefresh } from './pushToken.native';

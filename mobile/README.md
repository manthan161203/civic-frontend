# Civic Mobile App

The app for citizens (report issues, follow them, announcements, rewards, the AI assistant) and
workers (tasks, shifts, history, rewards). Admins who sign in are sent to a "use the web console"
screen. Expo SDK 58 with expo-router; it runs on Android, iOS and in the browser.

## Run it

From the repository root (see the [root README](../README.md) for installing). Always use
`npx expo`, never a global `expo-cli`.

```bash
cp mobile/.env.example mobile/.env
make run-mobile-web       # in the browser on http://localhost:8081
make run-mobile           # Expo Go on a phone on the same Wi-Fi (scan the QR code)
```

| Setting (`mobile/.env`) | Notes |
|---|---|
| `APP_ENV` | `development`, `staging` or `production`; picks the config in `app.config.js` |
| `EXPO_PUBLIC_API_URL` | The backend. On a phone use your computer's LAN address, not `localhost` |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Native maps (Maps SDK for Android and iOS); the web build does not use it |
| `EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY`, `EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID` | Optional. The web build's map: a browser key restricted to the Maps JavaScript API and a JavaScript Map ID. Without both, web uses MapLibre with OpenFreeMap tiles (no key) |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google sign-in |

Release builds refuse an `http://` or local API address, so a debug URL cannot ship by mistake.

With the backend's console SMS backend, the sign-in code is printed in the backend log (or returned
in the response when `OTP_ECHO_IN_RESPONSE=true`).

## Builds

EAS profiles are in `eas.json`: `development` (dev client), `staging` and `production`. Run
`eas init` once in `mobile/` to link the project, then for example
`npx eas-cli build -p android --profile staging`. Before a release, walk through
[DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md) on a real device.

### Push notifications

The backend sends with Firebase Cloud Messaging (Firebase project `civic-517005`), so the app
registers an FCM token from `@react-native-firebase/messaging`
(`src/features/notifications/pushToken.native.ts`); `expo-notifications` still asks for
permission and shows notifications while the app is open. Push needs a development or store
build: Expo Go has no Firebase, so there the app runs without a token, and the web build has none.

Firebase config files live in `../credentials/` (git-ignored): `google-services.json` (all three
Android packages) and `GoogleService-Info.<APP_ENV>.plist` (one per iOS bundle ID). EAS cloud
builds do not upload git-ignored files, so create them as EAS file variables once per environment:

```bash
npx eas-cli env:create --type file --name GOOGLE_SERVICES_JSON --value ../credentials/google-services.json --environment development
npx eas-cli env:create --type file --name GOOGLE_SERVICE_INFO_PLIST --value ../credentials/GoogleService-Info.development.plist --environment development
```

iOS push also needs an APNs key (Apple Developer account) uploaded to the Firebase project under
Project settings → Cloud Messaging.

## Where things are

```
app/(auth)/             sign-in (phone code, password, Google, Aadhaar)
app/(citizen)/          citizen tabs: home, report, map, announcements, profile, ...
app/(worker)/           worker tabs: tasks, shifts, history, rewards, profile, ...
app/issue/, app/task/   issue and task detail screens
src/api/client.js       the shared @civic/api-client with SecureStore tokens and offline hooks
src/api/<domain>.js     per-domain API modules on the legacy paths (announcements, issues, ...)
src/features/<domain>/  domains moved to /api/v1, in TypeScript (locations, auth, profile)
src/api/offlineQueue.js writes made offline, sent when the connection returns
src/store/              zustand stores (auth, notifications, ...)
src/components/         shared UI
```

## Checks

`make lint`, `make typecheck` and `make build-mobile-web` from the root. Mobile has no unit test
runner yet; the shared packages are tested from the admin suite.

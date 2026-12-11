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
| `EXPO_PUBLIC_ADMIN_URL` | The admin console "Open Admin Panel" opens for admins. Blank: `http://localhost:3000` in development, `admin.<domain>` from an `api.<domain>` API otherwise (no API to derive from hides the button). Production sets it in `eas.json`, the web image from `SITE_DOMAIN` |

Release builds refuse an `http://` or local API address, so a debug URL cannot ship by mistake.

With the backend's console SMS backend, the sign-in code is printed in the backend log (or returned
in the response when `OTP_ECHO_IN_RESPONSE=true`).

## Builds

EAS profiles are in `eas.json`: `development` (dev client), `staging` and `production`. Run
`eas init` once in `mobile/` to link the project, then for example
`npx eas-cli build -p android --profile staging`. Before a release, walk through
[DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md) on a real device.

Package names (Android) and bundle IDs (iOS) come from `app.config.js`: `tech.civicseva.app` for
production, `tech.civicseva.app.staging` and `tech.civicseva.app.dev`. The production package is
the Google Play listing's permanent ID; never change it after the first upload.

The Android permissions are kept to what Google Play accepts without extra declarations: location,
camera and microphone. Photos come from the system photo picker, so `READ_MEDIA_*` and storage
permissions are blocked (`android.blockedPermissions`), and voice notes play only in the
foreground (`expo-audio` with `enableBackgroundPlayback: false`, so no media foreground service).
A new permission needs a reason in the Play Console before it ships.

The production build needs these EAS variables (`npx eas-cli env:list production`):
`EXPO_PUBLIC_API_URL` (`https://api.civicseva.tech`), `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`,
`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_SENTRY_DSN` and the file variable
`GOOGLE_SERVICES_JSON`.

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

A tapped push (`issue_id`, `action_type`, `notification_id` in its data) opens the task screen for
a worker, the issue screen for a citizen and the inbox when it names no issue, whether the app
was in the background, closed or open (`src/features/notifications/pushRouting.ts`, wired in
`app/_layout.jsx`); opening it marks the notification read. A push that arrives while the app is
open refreshes the inbox and shows its title as a toast.

### Keyboard and worker location

`react-native-keyboard-controller` (its `KeyboardProvider` is in `app/_layout.jsx`) keeps fields
above the keyboard on Android, which draws edge-to-edge: forms use `KeyboardAwareScrollView`, the
assistant's composer a `KeyboardAvoidingView`, and every `Sheet` lifts itself. Location pickers
open each level in a full-height sheet. On the web all of these are plain views.

An on-duty worker's position is sent every 30 seconds by `src/features/workers/workerLocation.ts`.
It asks for the permission at most once per app session and never opens a system dialog from its
timer; when location is refused or off, Today shows a note with a button that asks again.

### Google sign-in

The login screen shows Google's own button (`src/features/auth/GoogleSignInButton.*`). On Android
and iOS it uses `@react-native-google-signin/google-signin`, so it needs a development or store
build and is hidden in Expo Go; on the web build it uses Google Identity Services. The ID token
goes to `POST /api/v1/auth/google`.

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the web OAuth client (the backend's `GOOGLE_CLIENT_ID`).
  Blank hides the button everywhere.
- `EXPO_PUBLIC_GOOGLE_iOS_CLIENT_ID`: the iOS client for this build's bundle ID. The config
  plugin turns it into the app's URL scheme; blank hides the button on iOS.
- Android needs no variable, but Google Cloud must have an Android client for the package and
  the signing key's SHA-1 (`eas credentials`), or sign-in fails with `DEVELOPER_ERROR`.
- Web: the site's address (`http://localhost:8081` locally) must be an authorised JavaScript
  origin of the web client.

### Sentry

`src/lib/sentry.ts` starts `@sentry/react-native` when `EXPO_PUBLIC_SENTRY_DSN` is set; every
`logger.error` becomes a Sentry event. It sends no user, headers, bodies, query strings,
screenshots or console output. In Expo Go only JavaScript errors are caught; native crashes need
a development or store build. Readable stack traces need the source maps: set `SENTRY_AUTH_TOKEN`
and `SENTRY_ORG` as EAS secrets and the build uploads them (without them it uploads nothing).

## Where things are

```
app/(auth)/             sign-in (password by default, a code by email, Google, Aadhaar), register,
                        forgot and reset password (the code is checked before the reset step),
                        change password (also opened from both profiles; Set a password when
                        the account has none)
app/(citizen)/          citizen tabs: Home, Map, Report (the saffron centre button), Rewards, Profile;
                        alerts, announcements and the assistant open from Home
app/(worker)/           worker tabs: Today, Map, Tasks (centre), Stats, Profile; alerts open
                        from Today, rewards from Stats, history and shifts from Stats and Profile
app/issue/, app/task/   issue and task detail screens
src/api/client.js       the shared @civic/api-client with SecureStore tokens and offline hooks
src/features/<domain>/  every API call, on /api/v1, in TypeScript (issues, workers, rewards, ...);
                        features/meta reads GET /api/v1/meta once (hides Change phone number
                        while phone_change_enabled is false)
src/api/offlineQueue.js writes made offline, sent when the connection returns
src/store/              zustand stores (auth, notifications, ...)
src/components/ui/      the Civic Seva 2.0 primitives: Button, Card, ListRow, Chip, Pill, Sheet,
                        ScreenHeader, IssueCard, TabBar, Icon (Lucide), ...
src/components/         other shared UI (ErrorState, Skeleton, Toast, OfflineBanner, AppImage);
                        ui/WebColumn centres the tab screens on a wide web window
app/+not-found.tsx      "Page not found" for any unknown address
src/theme/              useTheme() over @civic/ui-tokens, and Inter (fonts.ts), loaded behind the splash
src/i18n/               translations: useT(), t(), the language store, locales/{en,gu,hi}/<namespace>.json
```

Every screen follows `docs/DESIGN-SYSTEM.md` (Civic Seva 2.0): colours, radii and gradients from
`useTheme()`, text from `theme.type` plus `theme.fonts` (an Inter family per weight, never
`fontWeight`), icons from `src/components/ui/Icon.tsx`. App icon, adaptive icon and splash in
`assets/` are rendered from the logo in `website/assets/logo.svg`.

## Languages

The app speaks English, Gujarati and Hindi through a small in-house module, `src/i18n/` (no i18n
library): `const t = useT()` then `t('citizen.home.searchPlaceholder')`, with `{name}` parameters
and plurals by `count`. The dictionaries are one JSON file per namespace per language in
`src/i18n/locales/`. The language is the signed-in user's `language`; signed out, the last one
chosen on the phone, else the phone's own language, else English. Choosing one in setup or edit
profile (citizen or worker) switches the app at once. Issue types, statuses, priorities and roles come translated from
`@civic/domain` (pass the language). Gujarati and Hindi are drawn in the system face, since Inter
has neither script. How to add a key, the naming rules and the check:
[src/i18n/README.md](src/i18n/README.md). A native speaker must review the Gujarati and Hindi
before launch.

## Checks

`make lint`, `make typecheck`, `make i18n-check` and `make build-mobile-web` from the root. Mobile has no unit test
runner yet; the shared packages are tested from the admin suite.

## Public website

`website/` holds the public site (home page, `/contact`, `/privacy`, `/terms`, `/delete-account`, `/child-safety`, 404, `robots.txt`, `sitemap.xml`, `assets/`): plain HTML, CSS and a small script in the Civic Seva 2.0 design. Inter is self-hosted under `website/assets/fonts/` (Latin subsets, WOFF, with its licence), and nothing loads from another site, so Caddy's content security policy stays at `'self'`. The "Live from the platform" block reads `/api/v1/public/leaderboard` and stays hidden when that fails. `Dockerfile.web` fills in `__SITE_DOMAIN__`, `__API_URL__`, `__SUPPORT_EMAIL__` and `__PLAY_STORE_URL__` and serves it on port 8081 next to the web app on 8080 (`web.nginx.conf`). The Google Play links go to `PLAY_STORE_URL`, a build argument whose default is the opt-in page of the test (`https://play.google.com/apps/testing/tech.civicseva.app`); on launch day, changing it to the store listing URL is all that is needed. Every page carries Open Graph and Twitter card tags pointing at `assets/og-image.png` (1200x630: the logo and the hero line), so shared links show a preview; a new page also goes into `sitemap.xml`. Preview it with `python3 -m http.server -d mobile/website`.

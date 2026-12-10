/**
 * Expo app configuration.
 *
 * This replaces the static `app.json` so the build can target three
 * environments. Pick one with `APP_ENV`:
 *
 *   APP_ENV=development npx expo start
 *   eas build --profile staging      (eas.json sets APP_ENV=staging)
 *   eas build --profile production   (eas.json sets APP_ENV=production)
 *
 * Staging and development get their own bundle identifier and display name, so
 * all three can sit on one device without overwriting each other — and so
 * nobody files a bug from a staging build thinking it was production.
 *
 * Secrets are NOT defined here. `extra` carries the API URL, the environment
 * name and the Google client IDs, all of which are public by nature: anything
 * shipped in a mobile binary is readable by whoever holds the binary. Real
 * secrets belong to the backend.
 */

const APP_ENV = process.env.APP_ENV || process.env.EXPO_PUBLIC_APP_ENV || 'development';

/**
 * Per-environment settings.
 *
 * `apiUrl` falls back to `EXPO_PUBLIC_API_URL` in development so a device on
 * the same LAN can be pointed at a dev machine without editing this file.
 * Staging and production read from the environment too, because their real
 * hosts belong in CI, not in version control.
 */
const ENVIRONMENTS = {
  development: {
    name: 'Civic Seva (Dev)',
    slug: 'civic',
    scheme: 'civic-dev',
    iosBundleId: 'tech.civicseva.app.dev',
    androidPackage: 'tech.civicseva.app.dev',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000',
    // Required for http://<lan-ip>:8000 during development. Turned off below
    // for staging and production, where cleartext is a real risk.
    usesCleartextTraffic: true,
  },
  staging: {
    name: 'Civic Seva (Staging)',
    slug: 'civic',
    scheme: 'civic-staging',
    iosBundleId: 'tech.civicseva.app.staging',
    androidPackage: 'tech.civicseva.app.staging',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://staging-api.civic.example',
    usesCleartextTraffic: false,
  },
  production: {
    name: 'Civic Seva',
    slug: 'civic',
    scheme: 'civic',
    iosBundleId: 'tech.civicseva.app',
    androidPackage: 'tech.civicseva.app',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.civic.example',
    usesCleartextTraffic: false,
  },
};

const env = ENVIRONMENTS[APP_ENV];

/*
 * Firebase config files (Cloud Messaging). Not secrets, but kept out of git in ../credentials:
 * one google-services.json holds all three Android packages; iOS needs one plist per bundle ID.
 * EAS cloud builds do not upload git-ignored files, so there they come from EAS file
 * environment variables of the same names (`eas env:create --type file`).
 */
const GOOGLE_SERVICES_JSON =
  process.env.GOOGLE_SERVICES_JSON || '../credentials/google-services.json';
const GOOGLE_SERVICE_INFO_PLIST =
  process.env.GOOGLE_SERVICE_INFO_PLIST || `../credentials/GoogleService-Info.${APP_ENV}.plist`;

// Google sends the user back to the app at the reversed iOS client ID:
// "123-abc.apps.googleusercontent.com" becomes "com.googleusercontent.apps.123-abc". The scheme
// used to be written by hand from the whole ID, which iOS never matched.
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_iOS_CLIENT_ID || '';
const GOOGLE_IOS_URL_SCHEME = GOOGLE_IOS_CLIENT_ID
  ? `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT_ID.replace(/\.apps\.googleusercontent\.com$/, '')}`
  : null;

if (!env) {
  throw new Error(
    `Unknown APP_ENV "${APP_ENV}". Expected one of: ${Object.keys(ENVIRONMENTS).join(', ')}`,
  );
}

// Fail the build rather than ship a release binary aimed at a laptop, an
// emulator or a LAN: a staging or production app talks HTTPS to a public host.
// The old check caught only localhost and 127.0.0.1, so `http://10.0.2.2:8000`
// (the Android emulator's host alias) or a LAN IP went straight into a build.
const LOCAL_OR_PRIVATE_HOST =
  /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)/;
if (APP_ENV !== 'development') {
  let parsedUrl;
  try {
    parsedUrl = new URL(env.apiUrl);
  } catch {
    throw new Error(`APP_ENV=${APP_ENV} has an API URL that is not a URL: ${env.apiUrl}`);
  }
  if (parsedUrl.protocol !== 'https:' || LOCAL_OR_PRIVATE_HOST.test(parsedUrl.hostname)) {
    throw new Error(
      `Refusing to build ${APP_ENV} against ${env.apiUrl}: it must be https:// on a public host.`,
    );
  }
}

// R8 keep rules for Android release builds; see the expo-build-properties entry below.
const ANDROID_KEEP_RULES = [
  '-keep class androidx.work.** { *; }',
  '-keep class androidx.room.** { *; }',
  '-keep class * extends androidx.room.RoomDatabase { *; }',
].join('\n');

module.exports = () => ({
  expo: {
    name: env.name,
    slug: env.slug,
    platforms: ['android', 'ios', 'web'],
    version: '1.0.0',
    scheme: env.scheme,
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#1d4ed8',
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: env.iosBundleId,
      googleServicesFile: GOOGLE_SERVICE_INFO_PLIST,
      // Push: development builds talk to APNs' sandbox, store and TestFlight builds to production.
      entitlements: {
        'aps-environment': APP_ENV === 'development' ? 'development' : 'production',
      },
      config: {
        googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription: 'Civic Seva needs your location to show nearby issues.',
        NSCameraUsageDescription: 'Civic Seva needs camera access to photograph issues.',
        NSPhotoLibraryUsageDescription: 'Civic Seva needs photo library access to attach photos.',
        NSMicrophoneUsageDescription: 'Civic Seva needs microphone access to record voice reports.',
        ITSAppUsesNonExemptEncryption: false,
        // Lets iOS wake the app for a push that arrives in the background.
        UIBackgroundModes: ['remote-notification'],
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#1d4ed8',
      },
      package: env.androidPackage,
      usesCleartextTraffic: env.usesCleartextTraffic,
      googleServicesFile: GOOGLE_SERVICES_JSON,
      config: {
        googleMaps: { apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY },
      },
      permissions: [
        'android.permission.ACCESS_FINE_LOCATION',
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.CAMERA',
        'android.permission.RECORD_AUDIO',
      ],
      // Photos are picked with the system photo picker, which needs no storage permission. Google
      // Play asks apps that hold READ_MEDIA_* for a separate declaration, so libraries may not add
      // these back.
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.READ_MEDIA_IMAGES',
        'android.permission.READ_MEDIA_VIDEO',
        'android.permission.SYSTEM_ALERT_WINDOW',
      ],
    },
    web: { bundler: 'metro' },
    plugins: [
      'expo-router',
      // Backs the token store: iOS Keychain, Android Keystore-encrypted prefs.
      'expo-secure-store',
      'expo-font',
      [
        'expo-image-picker',
        {
          photosPermission: 'Allow Civic Seva to access your photo library to attach photos.',
          cameraPermission: 'Allow Civic Seva to access your camera to photograph issues.',
        },
      ],
      ['expo-location', { locationAlwaysAndWhenInUsePermission: 'Allow Civic Seva to use your location.' }],
      // Voice notes are recorded and played only while the app is open. Background playback would
      // add a media foreground service, which Google Play asks apps to justify with a demo video.
      [
        'expo-audio',
        {
          microphonePermission: 'Allow Civic Seva to record a voice note describing an issue.',
          enableBackgroundPlayback: false,
        },
      ],
      ['expo-notifications', { icon: './assets/notification-icon.png', color: '#1d4ed8' }],
      // A real FCM token on iOS and Android (src/features/notifications/pushToken.native.ts).
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      // React Native Firebase 27 on iOS needs dynamic frameworks; "static" breaks pod install.
      // Android release builds are shrunk by R8, which renamed the Room database class that
      // WorkManager looks up by name at startup, so every release build crashed on launch
      // ("Failed to create an instance of class androidx.work.impl.WorkDatabase"). Keep them.
      [
        'expo-build-properties',
        {
          ios: { useFrameworks: 'dynamic' },
          android: { extraProguardRules: ANDROID_KEEP_RULES },
        },
      ],
      // Google Sign-In (src/features/auth/GoogleSignInButton.native.tsx). iOS returns to the app
      // through a URL scheme made from the iOS client ID, so the plugin is added only with one.
      // Sentry: native crash reporting and, with SENTRY_AUTH_TOKEN in the build environment,
      // source map and debug symbol upload. Without the token the build uploads nothing.
      [
        '@sentry/react-native/expo',
        {
          organization: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT || 'civic-mobile',
          url: 'https://sentry.io/',
          disableAutoUpload: !process.env.SENTRY_AUTH_TOKEN,
        },
      ],
      ...(GOOGLE_IOS_URL_SCHEME
        ? [['@react-native-google-signin/google-signin', { iosUrlScheme: GOOGLE_IOS_URL_SCHEME }]]
        : []),
    ],
    extra: {
      // Read by src/config/env.js. Baked in at build time, so a released
      // binary cannot be re-pointed by the environment it happens to run in.
      appEnv: APP_ENV,
      apiUrl: env.apiUrl,
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_iOS_CLIENT_ID,
      googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
      aadhaarEnabled: process.env.EXPO_PUBLIC_AADHAAR_ENABLED,

      router: {},
      eas: { projectId: '9332e1d8-b6d4-469e-ae01-dda9806aa467' },
    },
  },
});

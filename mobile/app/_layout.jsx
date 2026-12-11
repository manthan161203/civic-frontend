import { useCallback, useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { AppState, ActivityIndicator, Alert, View, Text, Pressable, StyleSheet } from 'react-native';
import { useAuthStore, registerPushToken } from '../src/store/authStore';
import { onSessionEnded } from '../src/api/client';
import { startNetworkMonitoring, stopNetworkMonitoring } from '../src/api/networkStatus';
import { startAutoFlush, stopAutoFlush } from '../src/api/offlineQueue';
import { assertConfig } from '../src/config/env';
// Sourced from the shared API types package, which derives it from the
// backend's own role declarations — so this cannot drift from what the server
// actually enforces.
import { ADMIN_ROLES } from '@civic/api-types';
import { QueryClientProvider } from '@tanstack/react-query';
import Toast from '../src/components/Toast';
import { queryClient, wireQueryLifecycle } from '../src/lib/queryClient';
import { logger } from '../src/utils/logger';
import { initSentry, wrapRootComponent } from '../src/lib/sentry';
import { INTER_FONT_ASSETS, useTheme } from '../src/theme';
import { notify } from '../src/lib/notify';
import { useNotificationStore } from '../src/store/notificationStore';
import { buildPushKey, buildPushRoute, markPushOpened } from '../src/features/notifications/pushRouting';
import { getInitialPush, onPushOpened, onPushReceived } from '../src/features/notifications/pushToken';
import { t, useLanguageStore, useT } from '../src/i18n';

// Error reporting first, so a failure anywhere below is reported (src/lib/sentry.ts).
initSentry();

SplashScreen.preventAutoHideAsync();

/*
 * Validate configuration once, at module load.
 *
 * This replaces a check that only looked for a missing `EXPO_PUBLIC_API_URL`.
 * `assertConfig()` also catches the failures that actually reach production —
 * a release build pointing at localhost, or at plain HTTP — and distinguishes
 * warnings from errors instead of alerting on both.
 */
const CONFIG_PROBLEMS = assertConfig();

if (!__DEV__ && CONFIG_PROBLEMS.some((p) => p.level === 'error')) {
  setTimeout(() => {
    Alert.alert(t('common.errors.configTitle'), t('common.errors.configBody'), [{ text: t('common.actions.ok') }]);
  }, 500);
}



/**
 * Shown by expo-router when any screen throws while rendering, instead of a
 * blank screen (or, on device, a crash back to the home screen).
 *
 * @param {{ error: Error, retry: () => Promise<void> }} props
 */
export function ErrorBoundary({ error, retry }) {
  const theme = useTheme();
  const t = useT();
  useEffect(() => {
    logger.error('ErrorBoundary', 'A screen failed to render', error);
  }, [error]);

  return (
    <View style={[errorStyles.container, { backgroundColor: theme.colors.canvas }]} accessibilityRole="alert">
      <Text style={[theme.type.heading, errorStyles.centred, { color: theme.colors.ink }]}>
        {t('common.errors.screenCrashTitle')}
      </Text>
      <Text style={[theme.type.body, errorStyles.body, { color: theme.colors['ink-muted'] }]}>
        {t('common.errors.screenCrashBody')}
      </Text>
      <Pressable
        style={[errorStyles.button, { backgroundColor: theme.colors.primary, borderRadius: theme.radius.full }]}
        onPress={retry}
        accessibilityRole="button"
      >
        <Text style={[theme.type.label, { color: theme.colors['on-primary'] }]}>{t('common.actions.tryAgain')}</Text>
      </Pressable>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  centred: { textAlign: 'center' },
  body: { marginTop: 8, textAlign: 'center' },
  button: { marginTop: 16, paddingHorizontal: 24, minHeight: 48, justifyContent: 'center' },
});

function RootLayout() {
  const { isLoading: isSessionLoading, isAuthenticated, mustChangePassword, initSession } = useAuthStore();
  // Inter loads behind the splash screen. A font that fails to load is not fatal: text falls
  // back to the system face, so the app still starts.
  const [areFontsLoaded, fontError] = useFonts(INTER_FONT_ASSETS);
  // The remembered language is read behind the splash too, so the first screen is not drawn in
  // English and then redrawn in Gujarati.
  const isLanguageRestored = useLanguageStore((state) => state.isRestored);
  const isLoading = isSessionLoading || (!areFontsLoaded && !fontError) || !isLanguageRestored;
  const userLanguage = useAuthStore((state) => state.user?.language);
  const theme = useTheme();
  const t = useT();
  const router = useRouter();
  const segments = useSegments();
  const notifListenerRef = useRef(null);
  const notifResponseListenerRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  // A tapped push waits here until the session is loaded and the guard below has settled.
  const pendingPushRef = useRef(null);
  const handledPushKeysRef = useRef(new Set());
  const isNavigationReadyRef = useRef(false);

  const openPendingPush = useCallback(() => {
    const pushData = pendingPushRef.current;
    if (!pushData || !isNavigationReadyRef.current) return;
    pendingPushRef.current = null;
    markPushOpened(pushData);
    const route = buildPushRoute(pushData, useAuthStore.getState().user?.role);
    if (route) router.push(route);
  }, [router]);

  /*
   * One entry point for every way a push is opened: a tap while the app was in the background
   * (React Native Firebase, or expo-notifications for one it displayed), and the tap that
   * started the app from closed (both libraries can report it, so it is deduplicated).
   */
  const openPush = useCallback((pushData) => {
    const pushKey = buildPushKey(pushData);
    if (!pushKey || handledPushKeysRef.current.has(pushKey)) return;
    handledPushKeysRef.current.add(pushKey);
    pendingPushRef.current = pushData;
    openPendingPush();
  }, [openPendingPush]);

  // Queries pause offline and refetch when the app returns to the foreground.
  useEffect(() => wireQueryLifecycle(), []);

  useEffect(() => {
    useLanguageStore.getState().restoreLanguage();
    initSession();
  }, []);

  // The signed-in user's language wins: on every profile load, and whenever setup or edit
  // profile saves a new one. Signed out, the language stays the last one chosen.
  useEffect(() => {
    if (userLanguage) useLanguageStore.getState().setLanguage(userLanguage);
  }, [userLanguage]);

  /*
   * Watch connectivity for the lifetime of the app.
   *
   * Started here rather than inside the banner so the state survives
   * navigation — the banner mounts and unmounts with each tab layout, and
   * connectivity is not a per-screen concern.
   */
  useEffect(() => {
    startNetworkMonitoring();
    // Replay anything queued while offline as soon as the connection returns.
    // Edge-triggered on the offline → online transition, not polled.
    startAutoFlush();
    return () => {
      stopAutoFlush();
      stopNetworkMonitoring();
    };
  }, []);

  /*
   * The transport decides when a session is unrecoverable; routing is this
   * component's job.
   *
   * The client used to reach into the auth store from inside its axios
   * interceptor via a dynamic `import()`, which hid the dependency and made
   * the transport untestable in isolation. It now just announces the event.
   */
  useEffect(
    () =>
      onSessionEnded(() => {
        useAuthStore.getState().clearSession();
        router.replace('/(auth)/login');
      }),
    [router],
  );

  // Set up push notification listeners once the app is mounted
  useEffect(() => {
    let Notifications;
    const setupListeners = async () => {
      try {
        Notifications = await import('expo-notifications');

        // Configure how notifications behave while app is foregrounded
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
          }),
        });

        // A notification expo-notifications showed while the app was open: refresh the inbox.
        notifListenerRef.current = Notifications.addNotificationReceivedListener(() => {
          useNotificationStore.getState().fetchNotifications();
        });

        // A tap on a notification expo-notifications showed, and the tap that started the app.
        notifResponseListenerRef.current = Notifications.addNotificationResponseReceivedListener(
          (response) => openPush(response.notification.request.content.data),
        );
        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (lastResponse) openPush(lastResponse.notification.request.content.data);
      } catch {
        // expo-notifications not available (web or simulator without push support)
      }
    };

    setupListeners();

    // Firebase delivers the pushes (src/features/notifications/pushToken): a tap while in the
    // background, the tap that started the app, and a push that arrives while it is open, which
    // FCM does not show by itself.
    const unsubscribePushOpened = onPushOpened(openPush);
    getInitialPush()
      .then((pushData) => {
        if (pushData) openPush(pushData);
      })
      .catch((error) => logger.warn('RootLayout', 'Could not read the push that opened the app', error));
    const unsubscribePushReceived = onPushReceived((_pushData, title) => {
      useNotificationStore.getState().fetchNotifications();
      if (title) notify.info(title);
    });

    // Re-register FCM token when app comes back to foreground (covers reinstall/token expiry)
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        registerPushToken();
      }
      appStateRef.current = nextState;
    });

    return () => {
      if (notifListenerRef.current?.remove) notifListenerRef.current.remove();
      if (notifResponseListenerRef.current?.remove) notifResponseListenerRef.current.remove();
      unsubscribePushOpened();
      unsubscribePushReceived();
      appStateSub.remove();
    };
  }, [openPush]);

  useEffect(() => {
    if (isLoading) return;
    SplashScreen.hideAsync();
    // Pushes open only once this pass leaves the user where they belong (the end of it).
    isNavigationReadyRef.current = false;

    const inAuth = segments[0] === '(auth)';
    const inNotFound = segments[0] === '+not-found';
    const inAdminBlocked = segments[0] === 'admin-blocked';
    const inChangePassword = segments.join('/').includes('change-password');
    const inSetup = segments.join('/').includes('setup');
    const { user } = useAuthStore.getState();
    const isCitizen = !user?.role || user?.role === 'citizen';

    // "Page not found" is for everyone, signed in or not: it has its own way home.
    if (inNotFound) return;

    // Not authenticated → send to login. Change password is under (auth) but needs a session
    // (B12): signed out, its form could only fail.
    if (!isAuthenticated && (!inAuth || inChangePassword)) {
      router.replace('/(auth)/login');
      return;
    }

    // Not authenticated but already in auth screens → do nothing
    if (!isAuthenticated) return;

    // Authenticated below this point ─────────────────────────────────────────

    // Force password change gate — workers on first login must change password
    if (mustChangePassword && !inChangePassword) {
      router.replace('/(auth)/change-password');
      return;
    }

    // Citizen-only: require complete profile before accessing app
    // (Workers are set up by admins; admins use web dashboard)
    // Checked before leaving the sign-in screens, so a new citizen goes straight to setup
    // instead of through the home tab, one redirect instead of two.
    if (isCitizen && !inSetup && !inChangePassword) {
      const isProfileIncomplete = !user?.name
        || !user?.email
        || !user?.ward_id
        || !user?.latitude
        || !user?.longitude
        || !user?.language;

      if (isProfileIncomplete) {
        router.replace('/(citizen)/setup');
        return;
      }
    }

    // Route authenticated user out of auth screens to the right home
    // Skip if on change-password (auth screen that requires being authenticated)
    if (inAuth && !inChangePassword) {
      if (ADMIN_ROLES.includes(user?.role)) {
        router.replace('/admin-blocked');
      } else if (user?.role === 'worker') {
        router.replace('/(worker)/');
      } else {
        router.replace('/(citizen)/');
      }
      return;
    }

    // Block admin users from citizen/worker screens
    if (ADMIN_ROLES.includes(user?.role) && !inAdminBlocked) {
      router.replace('/admin-blocked');
      return;
    }

    isNavigationReadyRef.current = true;
    openPendingPush();
  }, [isLoading, isAuthenticated, mustChangePassword, segments, openPendingPush]);

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <GestureHandlerRootView style={[styles.loading, { backgroundColor: theme.colors.primary }]}>
          <ActivityIndicator size="large" color={theme.colors['on-primary']} />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    );
  }

  return (
    /*
     * SafeAreaProvider is what makes `useSafeAreaInsets` return real numbers.
     *
     * `react-native-safe-area-context` was a declared dependency imported by
     * nothing, so every screen either hardcoded a padding (`paddingTop: 60`
     * standing in for a notch) or ran under the status bar and the home
     * indicator. Two screens used the deprecated core `SafeAreaView`, which is
     * iOS-only — and SDK 54 defaults Android to edge-to-edge, so those were
     * broken on Android specifically.
     *
     * It has to sit above the navigator: React Navigation reads the same
     * context to inset its own header and tab bar.
     */
    <SafeAreaProvider>
    <QueryClientProvider client={queryClient}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    {/*
     * Keyboard handling for every screen and sheet (react-native-keyboard-controller). Android
     * draws edge-to-edge, where the window no longer resizes for the keyboard and React
     * Native's own KeyboardAvoidingView did nothing, so inputs sat under the keyboard. On the
     * web it is a plain view.
     */}
    <KeyboardProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(citizen)" />
        <Stack.Screen name="(worker)" />
        <Stack.Screen name="admin-blocked" />
        <Stack.Screen name="issue/[id]" options={detailHeaderOptions(theme, t('nav.screens.issueDetails'), t('common.actions.back'))} />
        <Stack.Screen name="task/[id]" options={detailHeaderOptions(theme, t('nav.screens.taskDetails'), t('common.actions.back'))} />
      </Stack>
      <Toast />
    </KeyboardProvider>
    </GestureHandlerRootView>
    </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/** The white header the issue and task detail screens open with. */
function detailHeaderOptions(theme, title, backTitle) {
  return {
    headerShown: true,
    title,
    headerBackTitle: backTitle,
    headerStyle: { backgroundColor: theme.colors.surface },
    headerTintColor: theme.colors.ink,
    headerTitleStyle: { ...theme.fonts.bold, fontSize: theme.type.heading.fontSize },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: theme.colors.canvas },
  };
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

export default wrapRootComponent(RootLayout);

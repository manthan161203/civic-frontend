import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { shareWorkerLocation, stopSharingWorkerLocation } from '../../src/features/workers/workerLocation';
import OfflineBanner from '../../src/components/OfflineBanner';
import TabBar from '../../src/components/ui/TabBar';
import WebColumn from '../../src/components/ui/WebColumn';
import { useTheme } from '../../src/theme';
import { HIDDEN_TAB_OPTIONS } from '@/lib/navigation.constants';
import { useT } from '@/i18n';

/*
 * The same floating tab bar as citizens, with Tasks as the saffron action in the middle. Alerts
 * and rewards have no tab of their own any more: Today opens alerts (the bell) and Stats opens
 * rewards; history, shifts and the leaderboard are opened from Stats and Profile as before.
 */
const LOCATION_INTERVAL_MS = 30 * 1000;

/** The tab buttons; labels are dictionary keys, read in the current language when drawn. */
const WORKER_TABS = [
  { name: 'index', labelKey: 'nav.workerTabs.today', icon: 'home' },
  { name: 'map', labelKey: 'nav.workerTabs.map', icon: 'map' },
  {
    name: 'tasks',
    labelKey: 'nav.workerTabs.tasks',
    icon: 'list-checks',
    isCentral: true,
    accessibilityLabelKey: 'nav.workerTabs.tasksAccessibility',
  },
  { name: 'performance', labelKey: 'nav.workerTabs.stats', icon: 'chart' },
  { name: 'profile', labelKey: 'nav.workerTabs.profile', icon: 'user' },
];

export default function WorkerLayout() {
  const { user } = useAuthStore();
  const { fetchNotifications } = useNotificationStore();
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const tabItems = WORKER_TABS.map(({ labelKey, accessibilityLabelKey, ...tab }) => ({
    ...tab,
    label: t(labelKey),
    accessibilityLabel: accessibilityLabelKey ? t(accessibilityLabelKey) : undefined,
  }));
  const isOnDuty = Boolean(user?.is_online);

  useEffect(() => {
    if (user && user.role === 'citizen') router.replace('/(citizen)/');
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  /*
   * While on duty, the position goes to the backend every 30 seconds and on each return to the
   * app. Only this first run may show the permission prompt, once per app session; the timer
   * and the foreground handler only check it, because the prompt itself sends the app to the
   * background and back, and asking from there looped (src/features/workers/workerLocation.ts).
   */
  useEffect(() => {
    if (!isOnDuty) {
      stopSharingWorkerLocation();
      return undefined;
    }
    shareWorkerLocation({ mayAsk: true });
    const interval = setInterval(() => shareWorkerLocation(), LOCATION_INTERVAL_MS);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') shareWorkerLocation();
    });
    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [isOnDuty]);

  return (
    <WebColumn>
      <OfflineBanner />
      <Tabs
        tabBar={(props) => <TabBar {...props} items={tabItems} />}
        screenOptions={{
          // Every screen draws its own header (src/components/ui/ScreenHeader).
          headerShown: false,
          sceneStyle: { backgroundColor: theme.colors.canvas },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('nav.workerTabs.today') }} />
        <Tabs.Screen name="map" options={{ title: t('nav.workerTabs.map') }} />
        <Tabs.Screen name="tasks" options={{ title: t('nav.workerTabs.tasks') }} />
        <Tabs.Screen name="performance" options={{ title: t('nav.workerTabs.stats') }} />
        <Tabs.Screen name="profile" options={{ title: t('nav.workerTabs.profile') }} />
        {/* Opened with router.push, without a tab button; see HIDDEN_TAB_OPTIONS. */}
        <Tabs.Screen name="notifications" options={{ ...HIDDEN_TAB_OPTIONS, title: t('nav.screens.alerts') }} />
        <Tabs.Screen name="rewards" options={{ ...HIDDEN_TAB_OPTIONS, title: t('nav.screens.rewards') }} />
        <Tabs.Screen name="history" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="shifts" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="leaderboard" options={HIDDEN_TAB_OPTIONS} />
        {/* `task-detail` was removed: it was hidden from the tabs, nothing
            navigated to it, and it called two workersApi methods that do not
            exist (getTaskDetail / updateTaskStatus). The live screen is
            app/task/[id].jsx, which every path already used. */}
      </Tabs>
    </WebColumn>
  );
}


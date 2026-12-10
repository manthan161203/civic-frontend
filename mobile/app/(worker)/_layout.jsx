import { Tabs, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { workersApi } from '../../src/features/workers/workers.api';
import OfflineBanner from '../../src/components/OfflineBanner';
import TabBar from '../../src/components/ui/TabBar';
import { useTheme } from '../../src/theme';
import { logger } from '../../src/utils/logger';
import { HIDDEN_TAB_OPTIONS } from '@/lib/navigation.constants';

/*
 * The same floating tab bar as citizens, with Tasks as the saffron action in the middle. Alerts
 * and rewards have no tab of their own any more: Today opens alerts (the bell) and Stats opens
 * rewards; history, shifts and the leaderboard are opened from Stats and Profile as before.
 */
const WORKER_TABS = [
  { name: 'index', label: 'Today', icon: 'home' },
  { name: 'map', label: 'Map', icon: 'map' },
  { name: 'tasks', label: 'Tasks', icon: 'list-checks', isCentral: true, accessibilityLabel: 'My tasks' },
  { name: 'performance', label: 'Stats', icon: 'chart' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

export default function WorkerLayout() {
  const { user } = useAuthStore();
  const { fetchNotifications } = useNotificationStore();
  const router = useRouter();
  const theme = useTheme();
  const locationIntervalRef = useRef(null);

  useEffect(() => {
    if (user && user.role === 'citizen') router.replace('/(citizen)/');
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Location tracking — send every 2 minutes while app is active
  useEffect(() => {
    let cancelled = false;

    const sendLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          logger.warn('Background location permission not granted; positions will not update');
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!cancelled) {
          workersApi.updateLocation(pos.coords.latitude, pos.coords.longitude)
            .catch(err => {
              logger.warn('WorkerLayout', 'Failed to update location', err);
            });
        }
      } catch (err) {
        logger.warn('WorkerLayout', 'Location tracking error', err);
      }
    };

    sendLocation();
    locationIntervalRef.current = setInterval(sendLocation, 30 * 1000); // every 30 sec

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sendLocation();
    });

    return () => {
      cancelled = true;
      clearInterval(locationIntervalRef.current);
      appStateSub.remove();
    };
  }, []);

  return (
    <>
      <OfflineBanner />
      <Tabs
        tabBar={(props) => <TabBar {...props} items={WORKER_TABS} />}
        screenOptions={{
          // Every screen draws its own header (src/components/ui/ScreenHeader).
          headerShown: false,
          sceneStyle: { backgroundColor: theme.colors.canvas },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
        <Tabs.Screen name="map" options={{ title: 'Map' }} />
        <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
        <Tabs.Screen name="performance" options={{ title: 'Stats' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        {/* Opened with router.push, without a tab button; see HIDDEN_TAB_OPTIONS. */}
        <Tabs.Screen name="notifications" options={{ ...HIDDEN_TAB_OPTIONS, title: 'Alerts' }} />
        <Tabs.Screen name="rewards" options={{ ...HIDDEN_TAB_OPTIONS, title: 'Rewards' }} />
        <Tabs.Screen name="history" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="shifts" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="leaderboard" options={HIDDEN_TAB_OPTIONS} />
        {/* `task-detail` was removed: it was hidden from the tabs, nothing
            navigated to it, and it called two workersApi methods that do not
            exist (getTaskDetail / updateTaskStatus). The live screen is
            app/task/[id].jsx, which every path already used. */}
      </Tabs>
    </>
  );
}


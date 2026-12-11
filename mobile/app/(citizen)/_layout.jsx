import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import OfflineBanner from '../../src/components/OfflineBanner';
import TabBar from '../../src/components/ui/TabBar';
import WebColumn from '../../src/components/ui/WebColumn';
import { useTheme } from '../../src/theme';
import { HIDDEN_TAB_OPTIONS } from '@/lib/navigation.constants';

/*
 * The floating tab bar: Home, Map, the saffron Report button, Rewards, Profile. Alerts,
 * announcements and the assistant have no tab of their own any more; Home opens them (the bell,
 * the announcement card and the "Ask" quick action), and they keep HIDDEN_TAB_OPTIONS.
 */
const CITIZEN_TABS = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'map', label: 'Map', icon: 'map' },
  { name: 'report', label: 'Report', icon: 'plus', isCentral: true, accessibilityLabel: 'Report an issue' },
  { name: 'performance', label: 'Rewards', icon: 'award' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

export default function CitizenLayout() {
  const { user } = useAuthStore();
  const { fetchNotifications, fetchAnnouncementBadge } = useNotificationStore();
  const router = useRouter();
  const theme = useTheme();

  useEffect(() => {
    // Redirect workers to worker tabs; admin roles are blocked at root layout
    if (user?.role === 'worker') router.replace('/(worker)/');
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    fetchAnnouncementBadge();
  }, []);

  return (
    <WebColumn>
      <OfflineBanner />
      <Tabs
        tabBar={(props) => <TabBar {...props} items={CITIZEN_TABS} />}
        screenOptions={{
          // Every screen draws its own header (src/components/ui/ScreenHeader).
          headerShown: false,
          sceneStyle: { backgroundColor: theme.colors.canvas },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="map" options={{ title: 'Map' }} />
        {/* The report flow is full screen, with its own close button. */}
        <Tabs.Screen name="report" options={{ title: 'Report', tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="performance" options={{ title: 'Rewards' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        {/* Opened with router.push or a redirect, without a tab button; see HIDDEN_TAB_OPTIONS. */}
        <Tabs.Screen name="notifications" options={{ ...HIDDEN_TAB_OPTIONS, title: 'Alerts' }} />
        <Tabs.Screen name="announcements" options={{ ...HIDDEN_TAB_OPTIONS, title: 'Announcements' }} />
        <Tabs.Screen name="chat" options={{ ...HIDDEN_TAB_OPTIONS, title: 'AI Chat' }} />
        <Tabs.Screen name="leaderboard" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="subscriptions" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="setup" options={{ ...HIDDEN_TAB_OPTIONS, tabBarStyle: { display: 'none' } }} />
      </Tabs>
    </WebColumn>
  );
}

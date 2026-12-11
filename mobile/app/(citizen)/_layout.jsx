import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import OfflineBanner from '../../src/components/OfflineBanner';
import TabBar from '../../src/components/ui/TabBar';
import WebColumn from '../../src/components/ui/WebColumn';
import { useTheme } from '../../src/theme';
import { HIDDEN_TAB_OPTIONS } from '@/lib/navigation.constants';
import { useT } from '@/i18n';

/*
 * The floating tab bar: Home, Map, the saffron Report button, Rewards, Profile. Alerts,
 * announcements and the assistant have no tab of their own any more; Home opens them (the bell,
 * the announcement card and the "Ask" quick action), and they keep HIDDEN_TAB_OPTIONS.
 */
/** The tab buttons; labels are dictionary keys, read in the current language when drawn. */
const CITIZEN_TABS = [
  { name: 'index', labelKey: 'nav.citizenTabs.home', icon: 'home' },
  { name: 'map', labelKey: 'nav.citizenTabs.map', icon: 'map' },
  {
    name: 'report',
    labelKey: 'nav.citizenTabs.report',
    icon: 'plus',
    isCentral: true,
    accessibilityLabelKey: 'nav.citizenTabs.reportAccessibility',
  },
  { name: 'performance', labelKey: 'nav.citizenTabs.rewards', icon: 'award' },
  { name: 'profile', labelKey: 'nav.citizenTabs.profile', icon: 'user' },
];

export default function CitizenLayout() {
  const { user } = useAuthStore();
  const { fetchNotifications, fetchAnnouncementBadge } = useNotificationStore();
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const tabItems = CITIZEN_TABS.map(({ labelKey, accessibilityLabelKey, ...tab }) => ({
    ...tab,
    label: t(labelKey),
    accessibilityLabel: accessibilityLabelKey ? t(accessibilityLabelKey) : undefined,
  }));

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
        tabBar={(props) => <TabBar {...props} items={tabItems} />}
        screenOptions={{
          // Every screen draws its own header (src/components/ui/ScreenHeader).
          headerShown: false,
          sceneStyle: { backgroundColor: theme.colors.canvas },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('nav.citizenTabs.home') }} />
        <Tabs.Screen name="map" options={{ title: t('nav.citizenTabs.map') }} />
        {/* The report flow is full screen, with its own close button. */}
        <Tabs.Screen name="report" options={{ title: t('nav.citizenTabs.report'), tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="performance" options={{ title: t('nav.citizenTabs.rewards') }} />
        <Tabs.Screen name="profile" options={{ title: t('nav.citizenTabs.profile') }} />
        {/* Opened with router.push or a redirect, without a tab button; see HIDDEN_TAB_OPTIONS. */}
        <Tabs.Screen name="notifications" options={{ ...HIDDEN_TAB_OPTIONS, title: t('nav.screens.alerts') }} />
        <Tabs.Screen name="announcements" options={{ ...HIDDEN_TAB_OPTIONS, title: t('nav.screens.announcements') }} />
        <Tabs.Screen name="chat" options={{ ...HIDDEN_TAB_OPTIONS, title: t('nav.screens.aiChat') }} />
        <Tabs.Screen name="leaderboard" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="subscriptions" options={HIDDEN_TAB_OPTIONS} />
        <Tabs.Screen name="setup" options={{ ...HIDDEN_TAB_OPTIONS, tabBarStyle: { display: 'none' } }} />
      </Tabs>
    </WebColumn>
  );
}

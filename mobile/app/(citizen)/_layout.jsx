import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { View, Text } from 'react-native';
import OfflineBanner from '../../src/components/OfflineBanner';
import { Colors } from '../../src/theme';
import { HIDDEN_TAB_OPTIONS } from '@/lib/navigation.constants';

function BadgeIcon({ name, color, size, count }) {
  return (
    <View>
      <Ionicons name={name} size={size} color={color} />
      {count > 0 && (
        <View style={{
          position: 'absolute', top: -4, right: -6,
          backgroundColor: Colors.danger, borderRadius: 8,
          minWidth: 16, height: 16, justifyContent: 'center', alignItems: 'center',
        }}>
          <Text style={{ color: Colors.white, fontSize: 10, fontWeight: '700' }}>
            {count > 99 ? '99+' : count}
          </Text>
        </View>
      )}
    </View>
  );
}

export default function CitizenLayout() {
  const { user } = useAuthStore();
  const { unreadCount, fetchNotifications, announcementBadge, fetchAnnouncementBadge } = useNotificationStore();
  const router = useRouter();

  useEffect(() => {
    // Redirect workers to worker tabs; admin roles are blocked at root layout
    if (user?.role === 'worker') router.replace('/(worker)/');
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    fetchAnnouncementBadge();
  }, []);

  return (
    <>
      <OfflineBanner />
      <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.citizen,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: { borderTopWidth: 1, borderTopColor: Colors.divider, paddingBottom: 4 },
        headerStyle: { backgroundColor: Colors.citizen },
        headerTintColor: Colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: 'Report',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => (
            <BadgeIcon name="notifications" size={size} color={color} count={unreadCount} />
          ),
        }}
      />
      <Tabs.Screen
        name="announcements"
        options={{
          title: 'Announcements',
          tabBarIcon: ({ color, size }) => <BadgeIcon name="megaphone" size={size} color={color} count={announcementBadge} />,
        }}
      />
      <Tabs.Screen
        name="performance"
        options={{
          title: 'Rewards',
          tabBarIcon: ({ color, size }) => <Ionicons name="trophy" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'AI Chat',
          headerShown: true,
          headerStyle: { backgroundColor: '#1a56db' },
          headerTintColor: '#fff',
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses" size={size} color={color} />,
        }}
      />
      {/* Opened with router.push or a redirect, without a tab button; see HIDDEN_TAB_OPTIONS. */}
      <Tabs.Screen name="leaderboard" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="subscriptions" options={HIDDEN_TAB_OPTIONS} />
      <Tabs.Screen name="setup" options={{ ...HIDDEN_TAB_OPTIONS, tabBarStyle: { display: 'none' } }} />
    </Tabs>
    </>
  );
}


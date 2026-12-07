import { Tabs, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import Ionicons from '@react-native-vector-icons/ionicons';
import { View, Text, AppState } from 'react-native';
import * as Location from 'expo-location';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { workersApi } from '../../src/features/workers/workers.api';
import OfflineBanner from '../../src/components/OfflineBanner';
import { Colors } from '../../src/theme';
import { logger } from '../../src/utils/logger';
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

export default function WorkerLayout() {
  const { user } = useAuthStore();
  const { unreadCount, fetchNotifications } = useNotificationStore();
  const router = useRouter();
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
      screenOptions={{
        tabBarActiveTintColor: Colors.worker,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: { borderTopWidth: 1, borderTopColor: Colors.divider, paddingBottom: 4 },
        headerStyle: { backgroundColor: Colors.worker },
        headerTintColor: Colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Ionicons name="speedometer" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} />,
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
        name="performance"
        options={{
          title: 'Performance',
          tabBarIcon: ({ color, size }) => <Ionicons name="trophy" size={size} color={color} />,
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
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Rewards',
          tabBarIcon: ({ color, size }) => <Ionicons name="trophy" size={size} color={color} />,
        }}
      />
      {/* Hidden screens */}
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


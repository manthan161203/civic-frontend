import { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../src/components/PlatformMap';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import IconButton from '../../src/components/ui/IconButton';
import Card from '../../src/components/ui/Card';
import EmptyState from '../../src/components/ui/EmptyState';
import { useTheme } from '../../src/theme';

export default function WorkerMapScreen() {
  const router = useRouter();
  const theme = useTheme();
  const mapRef = useRef(null);
  const [tasks, setTasks] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    init();
    const interval = setInterval(updateLocation, 30000);
    return () => clearInterval(interval);
  }, []);

  const init = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setUserLocation(loc.coords);
        await workersApi.updateLocation(loc.coords.latitude, loc.coords.longitude);
        // Snap map to user location once loaded
        setTimeout(() => {
          mapRef.current?.animateToRegion({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }, 600);
        }, 300);
      }
      setTasks(await workersApi.listTasks());
    } catch {}
    setLoading(false);
  };

  const updateLocation = async () => {
    try {
      const loc = await Location.getCurrentPositionAsync({});
      setUserLocation(loc.coords);
      await workersApi.updateLocation(loc.coords.latitude, loc.coords.longitude);
    } catch {}
  };

  const pinColorFor = (priority) =>
    priority === 'urgent' ? theme.colors.danger : priority === 'high' ? theme.colors.saffron : theme.colors.primary;

  const header = (
    <ScreenHeader
      variant="surface"
      title="Task map"
      subtitle={loading ? 'Loading your tasks…' : `${tasks.length} active task${tasks.length !== 1 ? 's' : ''}`}
    />
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.canvas }]}>
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.canvas }]}>
      {header}
      <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          showsUserLocation
          showsMyLocationButton={false}
          initialRegion={
            userLocation
              ? { latitude: userLocation.latitude, longitude: userLocation.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 }
              : { latitude: 20.5937, longitude: 78.9629, latitudeDelta: 5, longitudeDelta: 5 }
          }
        >
          {tasks.map((task) =>
            task.latitude && task.longitude ? (
              <Marker
                key={task.id}
                coordinate={{ latitude: task.latitude, longitude: task.longitude }}
                pinColor={pinColorFor(task.priority)}
                title={task.issue_type?.replace('_', ' ')}
                description={task.address || task.description?.slice(0, 60)}
                onCalloutPress={() => router.push(`/task/${task.id}`)}
              />
            ) : null
          )}
        </MapView>

        {/* Empty state overlay */}
        {tasks.length === 0 && (
          <View style={styles.emptyOverlay} pointerEvents="box-none">
            <Card elevation="raised" style={styles.emptyCard}>
              <EmptyState
                icon="map"
                title="No tasks on the map"
                message="Go online on Today to start receiving task assignments."
                isCompact
              />
            </Card>
          </View>
        )}

        <IconButton
          icon="locate"
          accessibilityLabel="Show my location"
          variant="surface"
          size={48}
          iconSize={22}
          style={[styles.locationBtn, theme.elevation[2]]}
          onPress={() => {
            if (!userLocation) return;
            mapRef.current?.animateToRegion({
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
              latitudeDelta: 0.02,
              longitudeDelta: 0.02,
            });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  locationBtn: { position: 'absolute', bottom: 16, right: 16 },
  emptyOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  emptyCard: { alignSelf: 'stretch' },
});

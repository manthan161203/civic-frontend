import { useState, useEffect, useRef } from 'react';
import { getIssueTypeLabel } from '@civic/domain';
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

// India, when there is neither a task nor the worker's position to show.
const COUNTRY_REGION = { latitude: 20.5937, longitude: 78.9629, latitudeDelta: 5, longitudeDelta: 5 };
const CLOSE_DELTA = 0.02;
// Room around the markers so none sits under the edge or the location button.
const FIT_PADDING = { top: 64, right: 64, bottom: 96, left: 64 };
// Bounds padded by this share on each side when they become the opening region.
const REGION_MARGIN = 1.4;
// The native map lays itself out before it can move; the old code waited the same.
const FIT_DELAY_MS = 300;

const hasCoordinates = (task) => task.latitude != null && task.longitude != null;

/** A region that shows every point, used as the map's opening view. */
function regionAround(points) {
  if (!points.length) return COUNTRY_REGION;
  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);
  const [south, north] = [Math.min(...latitudes), Math.max(...latitudes)];
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)];
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max(CLOSE_DELTA, (north - south) * REGION_MARGIN),
    longitudeDelta: Math.max(CLOSE_DELTA, (east - west) * REGION_MARGIN),
  };
}

/** The worker's position, or null when it is refused or cannot be read. */
async function readWorkerPosition() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const position = await Location.getCurrentPositionAsync({});
    return position.coords;
  } catch {
    return null;
  }
}

/**
 * The worker's active tasks on a map. It opens fitted to the task markers, and to the worker too
 * when their position is known; it used to open on the worker alone, so a task 170 km away was
 * out of view. With no task it centres on the worker.
 */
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
    const [loadedTasks, coords] = await Promise.all([
      workersApi.listTasks().catch(() => []),
      readWorkerPosition(),
    ]);
    setTasks(loadedTasks);
    setUserLocation(coords);
    setLoading(false);
    if (coords) workersApi.updateLocation(coords.latitude, coords.longitude).catch(() => {});
  };

  const mappedTasks = tasks.filter(hasCoordinates);
  const workerPoint = userLocation ? { latitude: userLocation.latitude, longitude: userLocation.longitude } : null;
  const pointsToShow = [
    ...mappedTasks.map((task) => ({ latitude: task.latitude, longitude: task.longitude })),
    ...(mappedTasks.length && workerPoint ? [workerPoint] : []),
  ];
  const openingRegion = mappedTasks.length ? regionAround(pointsToShow) : workerPoint ? regionAround([workerPoint]) : COUNTRY_REGION;

  // The opening region is close; fitting with padding then keeps markers clear of the edges.
  useEffect(() => {
    if (loading || pointsToShow.length < 2) return undefined;
    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(pointsToShow, { edgePadding: FIT_PADDING, animated: true });
    }, FIT_DELAY_MS);
    return () => clearTimeout(timer);
    // Fitted once per load, not on every position update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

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
          initialRegion={openingRegion}
        >
          {mappedTasks.map((task) => (
            <Marker
              key={task.id}
              coordinate={{ latitude: task.latitude, longitude: task.longitude }}
              pinColor={pinColorFor(task.priority)}
              title={task.custom_issue_type_label || getIssueTypeLabel(task.issue_type)}
              description={task.address || task.description?.slice(0, 60)}
              onCalloutPress={() => router.push(`/task/${task.id}`)}
            />
          ))}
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
              latitudeDelta: CLOSE_DELTA,
              longitudeDelta: CLOSE_DELTA,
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

/**
 * Issues within 5 km, on a full-bleed map (Mobile-Map design): a floating title card and status
 * filters at the top, a locate button, and a card at the bottom that lists the nearest issues
 * or, once a pin is tapped, shows that issue with a way into it.
 *
 * The filters only narrow what is already loaded; the counts are the loaded issues, nothing
 * else. Pins take their colour from the status tone every other screen uses.
 *
 * The tab stays mounted, so coming back to it reloads the issues around the same point
 * (quietly, at most once every 30 seconds) instead of showing what was there when it first opened.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';
import { formatRelativeTime, getImageUrl, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';
import { ISSUE_STATUS_TONES } from '@civic/ui-tokens';

import { BASE_URL } from '../../src/api/client';
import AppImage from '../../src/components/AppImage';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../src/components/PlatformMap';
import Button from '../../src/components/ui/Button';
import Chip from '../../src/components/ui/Chip';
import EmptyState from '../../src/components/ui/EmptyState';
import Icon from '../../src/components/ui/Icon';
import IconButton from '../../src/components/ui/IconButton';
import IconTile from '../../src/components/ui/IconTile';
import ListRow from '../../src/components/ui/ListRow';
import Pill, { StatusPill } from '../../src/components/ui/Pill';
import { issuesApi } from '../../src/features/issues/issues.api';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';
import { logger } from '../../src/utils/logger';
import { useLanguage } from '@/i18n';

// How long to wait for a GPS fix before falling back to the saved home
// location. A permission prompt nobody answers never resolves at all.
const LOCATION_TIMEOUT_MS = 8000;
const NEARBY_RADIUS_KM = 5;
/** Returning to the map reloads the issues, but not more often than this. */
const REFETCH_INTERVAL_MS = 30000;
const MAX_LISTED = 3;
const AREA_DELTA = 0.02;
const ISSUE_DELTA = 0.01;
const TOP_OVERLAY_HEIGHT = 120;
const BOTTOM_OVERLAY_HEIGHT = 280;
const THUMB_SIZE = 84;

/** The status filters: which statuses each one keeps, and the tone of its dot. */
const FILTERS = [
  { key: 'all', label: 'All', statuses: null, tone: null },
  { key: 'new', label: 'New', statuses: ['open'], tone: ISSUE_STATUS_TONES.open },
  { key: 'active', label: 'Active', statuses: ['assigned', 'in_progress'], tone: ISSUE_STATUS_TONES.in_progress },
  { key: 'fixed', label: 'Fixed', statuses: ['resolved', 'closed'], tone: ISSUE_STATUS_TONES.resolved },
];

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Location timed out')), timeoutMs)),
  ]);
}

function describeOwner(issue) {
  if (issue.assigned_worker_name) {
    return ['resolved', 'closed'].includes(issue.status)
      ? `Fixed by ${issue.assigned_worker_name}`
      : `Assigned to ${issue.assigned_worker_name}`;
  }
  return issue.status === 'open' ? 'Waiting for a worker' : null;
}

export default function MapScreen() {
  const language = useLanguage();
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);
  const [issues, setIssues] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [isLiveLocation, setIsLiveLocation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterKey, setFilterKey] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  // Read by the focus reload, which must not change identity on every render.
  const loadedAtRef = useRef(0);
  const centreRef = useRef(null);

  const init = async () => {
    setLoading(true);
    setError(null);
    try {
      // The live position when it is available in time; otherwise the home
      // location saved at setup. The screen used to spin forever when the
      // permission prompt went unanswered, and showed nothing when it was denied.
      let coords = null;
      let isLive = false;
      try {
        const { status } = await withTimeout(
          Location.requestForegroundPermissionsAsync(),
          LOCATION_TIMEOUT_MS,
        );
        if (status === 'granted') {
          const position = await withTimeout(Location.getCurrentPositionAsync({}), LOCATION_TIMEOUT_MS);
          coords = position.coords;
          isLive = true;
        }
      } catch (locationError) {
        logger.warn('CitizenMap', 'No live location, using the saved home location', locationError);
      }
      if (!coords) {
        const { user } = useAuthStore.getState();
        if (user?.latitude != null && user?.longitude != null) {
          coords = { latitude: user.latitude, longitude: user.longitude };
        }
      }
      if (!coords) {
        setError('Turn on location access, or set your home location in Profile, to see nearby issues.');
        setLoading(false);
        return;
      }
      const loc = { coords };
      centreRef.current = { latitude: coords.latitude, longitude: coords.longitude };
      setUserLocation(loc.coords);
      setIsLiveLocation(isLive);
      const nearby = await issuesApi.listNearby({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        radiusKm: NEARBY_RADIUS_KM,
      });
      setIssues(nearby);
      loadedAtRef.current = Date.now();
      // After loading, snap map to user location
      setTimeout(() => {
        mapRef.current?.animateToRegion({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: AREA_DELTA,
          longitudeDelta: AREA_DELTA,
        }, 600);
      }, 300);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load nearby issues. Please try again.'));
    }
    setLoading(false);
  };

  const goToMyLocation = () => {
    if (!userLocation) return;
    mapRef.current?.animateToRegion({
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      latitudeDelta: AREA_DELTA,
      longitudeDelta: AREA_DELTA,
    });
  };

  useEffect(() => {
    init();
  }, []);

  // The first focus is the mount, which init() covers; later ones reload around the same point.
  useFocusEffect(
    useCallback(() => {
      const centre = centreRef.current;
      if (!centre || Date.now() - loadedAtRef.current < REFETCH_INTERVAL_MS) return;
      loadedAtRef.current = Date.now();
      issuesApi
        .listNearby({ latitude: centre.latitude, longitude: centre.longitude, radiusKm: NEARBY_RADIUS_KM })
        .then(setIssues)
        .catch((refreshError) => logger.warn('CitizenMap', 'Reloading nearby issues failed', refreshError));
    }, []),
  );

  // A chosen issue, from its pin or from the list, is brought to the middle of the map.
  useEffect(() => {
    const chosen = issues.find((issue) => issue.id === selectedId);
    if (!chosen?.latitude || !chosen?.longitude) return;
    mapRef.current?.animateToRegion({
      latitude: chosen.latitude,
      longitude: chosen.longitude,
      latitudeDelta: ISSUE_DELTA,
      longitudeDelta: ISSUE_DELTA,
    });
  }, [selectedId, issues]);

  const toneColor = (status) => colors[ISSUE_STATUS_TONES[status] ?? 'neutral'];

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[theme.type.body, styles.loadingText, { color: colors['ink-muted'] }]}>Loading nearby issues…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
        <EmptyState
          icon="alert-circle"
          title="Unable to load the map"
          message={error}
          action={{ label: 'Try again', onPress: init }}
        />
      </View>
    );
  }

  const filter = FILTERS.find((candidate) => candidate.key === filterKey) ?? FILTERS[0];
  const countFor = (candidate) =>
    candidate.statuses ? issues.filter((issue) => candidate.statuses.includes(issue.status)).length : issues.length;
  const visibleIssues = filter.statuses ? issues.filter((issue) => filter.statuses.includes(issue.status)) : issues;
  const selected = visibleIssues.find((issue) => issue.id === selectedId) ?? null;

  const renderSelected = (issue) => {
    const photo = getImageUrl(issue.before_photos?.[0], BASE_URL);
    const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language);
    const owner = describeOwner(issue);
    return (
      <>
        <View style={styles.selectedRow}>
          {photo ? (
            <AppImage source={{ uri: photo }} style={[styles.thumb, { borderRadius: theme.radius.md }]} />
          ) : (
            <View style={[styles.thumb, styles.placeholder, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.md }]}>
              <Icon name="image" size={26} color={colors.primary} />
            </View>
          )}
          <View style={styles.selectedText}>
            <View style={styles.pills}>
              <StatusPill status={issue.status} />
              {issue.created_at ? <Pill label={formatRelativeTime(issue.created_at)} /> : null}
            </View>
            <Text style={[theme.type.body, theme.fonts.bold, { color: colors.ink }]} numberOfLines={2}>
              {issue.description || typeLabel}
            </Text>
            {owner ? (
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={1}>
                {owner}
              </Text>
            ) : null}
          </View>
          <IconButton
            icon="close"
            accessibilityLabel="Close this issue"
            onPress={() => setSelectedId(null)}
            variant="soft"
            size={36}
            iconSize={18}
          />
        </View>
        <Button
          variant="dark"
          isFullWidth
          trailingIcon="arrow-right"
          onPress={() => router.push(`/issue/${issue.id}`)}
          style={styles.viewButton}
        >
          View details
        </Button>
      </>
    );
  };

  const renderSummary = () => {
    if (issues.length === 0) {
      return (
        <View style={styles.clear} accessible accessibilityLabel={`All clear. No issues reported within ${NEARBY_RADIUS_KM} km.`}>
          <IconTile icon="check-circle" tone="success" size={44} />
          <View style={styles.selectedText}>
            <Text style={[theme.type.body, theme.fonts.bold, { color: colors.ink }]}>All clear</Text>
            <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
              No issues reported within {NEARBY_RADIUS_KM} km
            </Text>
          </View>
        </View>
      );
    }
    if (visibleIssues.length === 0) {
      return (
        <Text style={[theme.type.body, styles.filteredEmpty, { color: colors['ink-muted'] }]}>
          No {filter.label.toLowerCase()} issues within {NEARBY_RADIUS_KM} km.
        </Text>
      );
    }
    return (
      <>
        <Text style={[theme.type.caption, theme.fonts.bold, styles.overline, { color: colors['ink-subtle'] }]}>
          {visibleIssues.length} {visibleIssues.length === 1 ? 'ISSUE' : 'ISSUES'} WITHIN {NEARBY_RADIUS_KM} KM
        </Text>
        {visibleIssues.slice(0, MAX_LISTED).map((issue, index) => (
          <ListRow
            key={issue.id}
            title={issue.description || getIssueTypeLabel(issue.issue_type, language)}
            subtitle={[getIssueStatusLabel(issue.status, language), issue.created_at ? formatRelativeTime(issue.created_at) : null]
              .filter(Boolean)
              .join(' · ')}
            leading={<View style={[styles.dot, { backgroundColor: toneColor(issue.status) }]} />}
            hasDivider={index > 0}
            onPress={() => setSelectedId(issue.id)}
            accessibilityHint="Shows it on the map"
            style={styles.listRow}
          />
        ))}
      </>
    );
  };

  return (
    <View style={styles.fill}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        showsMyLocationButton={false}
        // Keeps the map's own logo and controls clear of the cards drawn over it.
        mapPadding={{ top: insets.top + TOP_OVERLAY_HEIGHT, right: 0, bottom: BOTTOM_OVERLAY_HEIGHT, left: 0 }}
        initialRegion={
          userLocation
            ? {
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }
            : { latitude: 20.5937, longitude: 78.9629, latitudeDelta: 5, longitudeDelta: 5 }
        }
      >
        {visibleIssues.map((issue) =>
          issue.latitude && issue.longitude ? (
            <Marker
              key={issue.id}
              coordinate={{ latitude: issue.latitude, longitude: issue.longitude }}
              pinColor={toneColor(issue.status)}
              onPress={() => setSelectedId(issue.id)}
              accessibilityLabel={`${issue.description || getIssueTypeLabel(issue.issue_type, language)}, ${getIssueStatusLabel(issue.status, language)}`}
            />
          ) : null,
        )}
      </MapView>

      <View style={[styles.top, { top: insets.top + 8 }]} pointerEvents="box-none">
        <View
          style={[
            styles.titleCard,
            theme.elevation[2],
            { backgroundColor: colors.surface, borderRadius: theme.radius.md },
          ]}
        >
          <IconTile icon="pin" tone="primary" size={36} />
          <View style={styles.selectedText}>
            <Text style={[theme.type.body, theme.fonts.bold, { color: colors.ink }]} accessibilityRole="header">
              Nearby issues
            </Text>
            <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
              Within {NEARBY_RADIUS_KM} km of {isLiveLocation ? 'you' : 'your home'}
            </Text>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipScroll}
        >
          {FILTERS.map((candidate) => {
            const count = countFor(candidate);
            if (candidate.statuses && count === 0) return null;
            return (
              <Chip
                key={candidate.key}
                label={`${candidate.label} · ${count}`}
                accessibilityLabel={`${candidate.label}, ${count} ${count === 1 ? 'issue' : 'issues'}`}
                isSelected={filterKey === candidate.key}
                dotColor={candidate.tone ? colors[candidate.tone] : undefined}
                onPress={() => {
                  setFilterKey(candidate.key);
                  setSelectedId(null);
                }}
              />
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.bottom} pointerEvents="box-none">
        <IconButton
          icon="locate"
          accessibilityLabel="Go to my location"
          onPress={goToMyLocation}
          disabled={!userLocation}
          variant="surface"
          size={48}
          style={[styles.locate, theme.elevation[2]]}
        />
        <View
          style={[
            styles.sheet,
            theme.elevation[3],
            { backgroundColor: colors.surface, borderRadius: theme.radius.xl + 4 },
          ]}
        >
          {selected ? renderSelected(selected) : renderSummary()}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  loadingText: { marginTop: 12 },
  top: { position: 'absolute', left: 14, right: 14 },
  titleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14 },
  chipScroll: { marginTop: 10, marginHorizontal: -14 },
  chips: { gap: 8, paddingHorizontal: 14, paddingVertical: 4 },
  bottom: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  locate: { alignSelf: 'flex-end', marginBottom: 12 },
  sheet: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  selectedRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  selectedText: { flex: 1, gap: 4, minWidth: 0 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  viewButton: { marginTop: 14 },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  filteredEmpty: { textAlign: 'center', paddingVertical: 12 },
  overline: { letterSpacing: 0.5, marginBottom: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  listRow: { paddingHorizontal: 0 },
});

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import ErrorState from '../../src/components/ErrorState';
import { ListSkeleton } from '../../src/components/Skeleton';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import StatCard from '../../src/components/ui/StatCard';
import Card from '../../src/components/ui/Card';
import IconButton from '../../src/components/ui/IconButton';
import Sheet from '../../src/components/ui/Sheet';
import TextField from '../../src/components/ui/TextField';
import Button from '../../src/components/ui/Button';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { notify, notifyError, confirm } from '../../src/lib/notify';
import { getErrorMessage } from '@civic/api-client';

const DAYS = [
  { key: 'monday', label: 'Mon', full: 'Monday', num: 0 },
  { key: 'tuesday', label: 'Tue', full: 'Tuesday', num: 1 },
  { key: 'wednesday', label: 'Wed', full: 'Wednesday', num: 2 },
  { key: 'thursday', label: 'Thu', full: 'Thursday', num: 3 },
  { key: 'friday', label: 'Fri', full: 'Friday', num: 4 },
  { key: 'saturday', label: 'Sat', full: 'Saturday', num: 5 },
  { key: 'sunday', label: 'Sun', full: 'Sunday', num: 6 },
];

function timeToMinutes(t) {
  const [h, m] = (t || '00:00').split(':').map(Number);
  return h * 60 + m;
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 || 12;
  return `${display}:${m} ${ampm}`;
}

function validateTime(t) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

function calculateDuration(start, end) {
  const startMin = timeToMinutes(start);
  let endMin = timeToMinutes(end);
  // Handle shifts crossing midnight
  if (endMin <= startMin && endMin >= 0) {
    endMin += 24 * 60;
  }
  return (endMin - startMin) / 60;
}

function ShiftModal({ day, existing, onClose, onSaved }) {
  const [startTime, setStartTime] = useState(existing?.start_time || '09:00');
  const [endTime, setEndTime] = useState(existing?.end_time || '17:00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!validateTime(startTime)) { setError('Enter start time as HH:MM (24-hour)'); return; }
    if (!validateTime(endTime)) { setError('Enter end time as HH:MM (24-hour)'); return; }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be after start time'); return;
    }
    
    // Validate maximum 12-hour shift duration
    const duration = calculateDuration(startTime, endTime);
    if (duration > 12) {
      setError(`Shift duration (${duration.toFixed(1)}h) exceeds maximum of 12 hours`);
      return;
    }
    
    setSaving(true);
    setError('');
    try {
      await workersApi.setShift(day.num, startTime, endTime);
      onSaved({ day_of_week: day.num, start_time: startTime, end_time: endTime });
      onClose();
    } catch (err) {
      // Show backend error message if available
      const backendError = getErrorMessage(err);
      setError(backendError || 'Failed to save shift. Please try again.');
    }
    setSaving(false);
  };

  const theme = useTheme();
  const isValid = validateTime(startTime) && validateTime(endTime);
  return (
    <Sheet
      isVisible
      onClose={onClose}
      title={`${existing ? 'Edit' : 'Add'} shift`}
      subtitle={day.full}
      footer={
        <Button isFullWidth onPress={handleSave} isLoading={saving} loadingText="Saving…">
          Save shift
        </Button>
      }
    >
      <View style={styles.fieldGroup}>
        <View style={styles.field}>
          <TextField
            label="Start (24-hour)"
            value={startTime}
            onChangeText={setStartTime}
            placeholder="09:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>
        <View style={styles.field}>
          <TextField
            label="End (24-hour)"
            value={endTime}
            onChangeText={setEndTime}
            placeholder="17:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>
      </View>

      <Text style={[theme.type.caption, styles.centred, { color: isValid ? theme.colors.primary : theme.colors['ink-subtle'] }]}>
        {isValid
          ? `${formatTime(startTime)} to ${formatTime(endTime)} (${calculateDuration(startTime, endTime).toFixed(1)}h) · Max 12h`
          : 'Use 24-hour format, e.g. 09:00 or 17:30 (max 12 hours)'}
      </Text>

      {error ? (
        <Text style={[theme.type.caption, styles.centred, { color: theme.colors.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

export default function ShiftsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [editingDay, setEditingDay] = useState(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setShifts(await workersApi.listShifts());
    } catch (err) {
      // The error state below renders the message and a retry, so no toast:
      // announcing the same failure twice is how a screen ends up shouting.
      // Was `console.warn` only, which rendered as an empty week with no way
      // to tell a failed load from a genuinely unset schedule.
      setLoadError(err);
      logger.error('Failed to load shifts', err);
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleShiftSaved = useCallback((updatedShift) => {
    setShifts((prev) => {
      const exists = prev.findIndex((s) => s.day_of_week === updatedShift.day_of_week);
      if (exists >= 0) {
        const next = [...prev];
        next[exists] = { ...next[exists], ...updatedShift };
        return next;
      }
      return [...prev, updatedShift];
    });
  }, []);

  const getShift = (dayNum) => shifts.find((s) => s.day_of_week === dayNum);

  const handleDelete = async (dayNum, dayKey) => {
    const day = DAYS.find((d) => d.key === dayKey)?.full;
    const ok = await confirm({
      title: `Remove your ${day} shift?`,
      // Says the consequence, not just the action: a removed shift is not a
      // blank row, it is a day nothing gets assigned to you.
      message: `You will not be assigned tasks on ${day}s until you add it back.`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;

    try {
      await workersApi.deleteShift(dayNum);
      setShifts((prev) => prev.filter((s) => s.day_of_week !== dayNum));
      notify.success(`${day} shift removed.`);
    } catch (err) {
      notifyError(err, 'Could not remove that shift.');
    }
  };

  const header = <ScreenHeader title="My shifts" subtitle="When you can be assigned tasks" onBack={() => router.back()} />;

  if (loading) {
    return (
      <View style={styles.container}>
        {header}
        <ListSkeleton />
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.container}>
        {header}
        <ErrorState error={loadError} onRetry={load} />
      </View>
    );
  }

  const totalHours = shifts.reduce((acc, s) => {
    return acc + (timeToMinutes(s.end_time) - timeToMinutes(s.start_time)) / 60;
  }, 0);
  const { colors } = theme;

  return (
    // A FlatList of HH:MM time inputs rather than a ScrollView, so the avoider
    // wraps the container. Without it the later weekday rows sit under the
    // keyboard while being edited.
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {header}
      <View style={styles.summary}>
        <StatCard value={shifts.length} label="Days scheduled" tone="primary" icon="calendar" />
        <StatCard value={`${totalHours.toFixed(1)}h`} label="Weekly hours" tone="success" icon="clock" />
      </View>

      <FlatList
        data={DAYS}
        keyExtractor={(item) => item.key}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item: day }) => {
          const shift = getShift(day.num);
          return (
            <Card padding={12}>
              <View
                style={styles.dayRow}
              >
                <View
                  style={[
                    styles.dayTile,
                    { borderRadius: theme.radius.sm, backgroundColor: shift ? colors['primary-soft'] : colors['neutral-soft'] },
                  ]}
                >
                  <Text style={[theme.type.label, theme.fonts.bold, { color: shift ? colors.primary : colors['ink-subtle'] }]}>
                    {day.label}
                  </Text>
                </View>
                <View
                  style={styles.dayInfo}
                  accessible
                  accessibilityLabel={`${day.full}: ${shift ? `${formatTime(shift.start_time)} to ${formatTime(shift.end_time)}` : 'day off'}`}
                >
                  <Text style={[theme.type.body, theme.fonts.semibold, { color: colors.ink }]}>{day.full}</Text>
                  <Text style={[theme.type.caption, { color: shift ? colors['ink-muted'] : colors['ink-subtle'] }]}>
                    {shift ? `${formatTime(shift.start_time)} – ${formatTime(shift.end_time)}` : 'Day off'}
                  </Text>
                </View>
                <IconButton
                  icon={shift ? 'pencil' : 'plus'}
                  accessibilityLabel={shift ? `Edit ${day.full} shift` : `Add ${day.full} shift`}
                  variant="soft"
                  onPress={() => setEditingDay(day)}
                />
                {shift && (
                  <IconButton
                    icon="trash"
                    accessibilityLabel={`Remove ${day.full} shift`}
                    variant="plain"
                    onPress={() => handleDelete(day.num, day.key)}
                  />
                )}
              </View>
            </Card>
          );
        }}
        contentContainerStyle={styles.list}
      />

      {editingDay && (
        <ShiftModal
          day={editingDay}
          existing={getShift(editingDay.num)}
          onClose={() => setEditingDay(null)}
          onSaved={handleShiftSaved}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summary: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  list: { padding: 16, paddingBottom: 32, gap: 10 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayTile: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  dayInfo: { flex: 1, gap: 2 },
  fieldGroup: { flexDirection: 'row', gap: 12 },
  field: { flex: 1 },
  centred: { textAlign: 'center' },
});

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl,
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
import { t as translateNow, useT } from '@/i18n';

// Day names are read in the current language: worker.shifts.days.<key> and daysShort.<key>.
const DAYS = [
  { key: 'monday', num: 0 },
  { key: 'tuesday', num: 1 },
  { key: 'wednesday', num: 2 },
  { key: 'thursday', num: 3 },
  { key: 'friday', num: 4 },
  { key: 'saturday', num: 5 },
  { key: 'sunday', num: 6 },
];

/** The longest shift the app lets a worker set, in hours. */
const MAX_SHIFT_HOURS = 12;

function getDayName(translate, dayKey) {
  return translate(`worker.shifts.days.${dayKey}`);
}

function timeToMinutes(t) {
  const [h, m] = (t || '00:00').split(':').map(Number);
  return h * 60 + m;
}

/** `17:30` as `5:30 PM`, with the AM/PM wording from the dictionary. */
function formatTime(translate, t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = parseInt(h, 10);
  const display = `${hour % 12 || 12}:${m}`;
  return translate(hour >= 12 ? 'worker.shifts.timePm' : 'worker.shifts.timeAm', { time: display });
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
  const translate = useT();
  const [startTime, setStartTime] = useState(existing?.start_time || '09:00');
  const [endTime, setEndTime] = useState(existing?.end_time || '17:00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!validateTime(startTime)) { setError(translate('worker.shifts.startFormatError')); return; }
    if (!validateTime(endTime)) { setError(translate('worker.shifts.endFormatError')); return; }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError(translate('worker.shifts.endBeforeStartError')); return;
    }
    
    // Validate maximum 12-hour shift duration
    const duration = calculateDuration(startTime, endTime);
    if (duration > MAX_SHIFT_HOURS) {
      setError(translate('worker.shifts.tooLongError', { hours: duration.toFixed(1), max: MAX_SHIFT_HOURS }));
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
      setError(backendError || translate('worker.shifts.saveFailed'));
    }
    setSaving(false);
  };

  const theme = useTheme();
  const isValid = validateTime(startTime) && validateTime(endTime);
  return (
    <Sheet
      isVisible
      onClose={onClose}
      title={translate(existing ? 'worker.shifts.editTitle' : 'worker.shifts.addTitle')}
      subtitle={getDayName(translate, day.key)}
      footer={
        <Button isFullWidth onPress={handleSave} isLoading={saving} loadingText={translate('common.words.saving')}>
          {translate('worker.shifts.saveShift')}
        </Button>
      }
    >
      <View style={styles.fieldGroup}>
        <View style={styles.field}>
          <TextField
            label={translate('worker.shifts.startLabel')}
            value={startTime}
            onChangeText={setStartTime}
            placeholder="09:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>
        <View style={styles.field}>
          <TextField
            label={translate('worker.shifts.endLabel')}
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
          ? translate('worker.shifts.preview', {
              start: formatTime(translate, startTime),
              end: formatTime(translate, endTime),
              hours: calculateDuration(startTime, endTime).toFixed(1),
              max: MAX_SHIFT_HOURS,
            })
          : translate('worker.shifts.formatHint', { max: MAX_SHIFT_HOURS })}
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
  const translate = useT();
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
    const day = getDayName(translateNow, dayKey);
    const ok = await confirm({
      title: translateNow('worker.shifts.removeTitle', { day }),
      // Says the consequence, not just the action: a removed shift is not a
      // blank row, it is a day nothing gets assigned to you.
      message: translateNow('worker.shifts.removeMessage', { day }),
      confirmLabel: translateNow('worker.shifts.removeConfirm'),
      destructive: true,
    });
    if (!ok) return;

    try {
      await workersApi.deleteShift(dayNum);
      setShifts((prev) => prev.filter((s) => s.day_of_week !== dayNum));
      notify.success(translateNow('worker.shifts.removed', { day }));
    } catch (err) {
      notifyError(err, translateNow('worker.shifts.removeFailed'));
    }
  };

  const header = (
    <ScreenHeader title={translate('worker.shifts.title')} subtitle={translate('worker.shifts.subtitle')} onBack={() => router.back()} />
  );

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
    // The times are typed in ShiftModal, a Sheet, which keeps its fields above the keyboard.
    <View style={styles.container}>
      {header}
      <View style={styles.summary}>
        <StatCard value={shifts.length} label={translate('worker.shifts.daysScheduled')} tone="primary" icon="calendar" />
        <StatCard
          value={translate('worker.shifts.hoursValue', { hours: totalHours.toFixed(1) })}
          label={translate('worker.shifts.weeklyHours')}
          tone="success"
          icon="clock"
        />
      </View>

      <FlatList
        data={DAYS}
        keyExtractor={(item) => item.key}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item: day }) => {
          const shift = getShift(day.num);
          const dayName = getDayName(translate, day.key);
          const shiftStart = shift ? formatTime(translate, shift.start_time) : null;
          const shiftEnd = shift ? formatTime(translate, shift.end_time) : null;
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
                    {translate(`worker.shifts.daysShort.${day.key}`)}
                  </Text>
                </View>
                <View
                  style={styles.dayInfo}
                  accessible
                  accessibilityLabel={
                    shift
                      ? translate('worker.shifts.dayShiftAccessibility', { day: dayName, start: shiftStart, end: shiftEnd })
                      : translate('worker.shifts.dayOffAccessibility', { day: dayName })
                  }
                >
                  <Text style={[theme.type.body, theme.fonts.semibold, { color: colors.ink }]}>{dayName}</Text>
                  <Text style={[theme.type.caption, { color: shift ? colors['ink-muted'] : colors['ink-subtle'] }]}>
                    {shift
                      ? translate('worker.shifts.timeRange', { start: shiftStart, end: shiftEnd })
                      : translate('worker.shifts.dayOff')}
                  </Text>
                </View>
                <IconButton
                  icon={shift ? 'pencil' : 'plus'}
                  accessibilityLabel={translate(
                    shift ? 'worker.shifts.editDayAccessibility' : 'worker.shifts.addDayAccessibility',
                    { day: dayName },
                  )}
                  variant="soft"
                  onPress={() => setEditingDay(day)}
                />
                {shift && (
                  <IconButton
                    icon="trash"
                    accessibilityLabel={translate('worker.shifts.removeDayAccessibility', { day: dayName })}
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
    </View>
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

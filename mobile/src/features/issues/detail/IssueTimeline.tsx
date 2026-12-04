/** The issue's steps, newest first, from the timestamps the server derives them from. */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueTimelineEvent } from '@civic/api-types';
import { formatDateTime } from '@civic/domain';

import { useTheme } from '../../../theme';

/** An event without a time sorts last. */
function timeOf(event: IssueTimelineEvent): number {
  return event.at ? Date.parse(event.at) : 0;
}

export default function IssueTimeline({ events }: { events: IssueTimelineEvent[] }) {
  const theme = useTheme();
  if (events.length === 0) return null;
  // Newest first: what happened last is what a reader opening the issue wants to know.
  // Sorted by time rather than reversed, so the order holds whatever order the server sends.
  const newestFirst = [...events].sort((first, second) => timeOf(second) - timeOf(first));
  return (
    <View accessibilityRole="list" accessibilityLabel="What happened so far">
      {newestFirst.map((event, index) => {
        const isLatest = index === 0;
        return (
          <View key={`${event.event}-${event.at}-${index}`} style={styles.item} accessibilityRole="text">
            <View
              style={[
                styles.dot,
                { backgroundColor: isLatest ? theme.colors.primary : theme.colors['border-strong'] },
              ]}
            />
            {index < newestFirst.length - 1 && <View style={[styles.line, { backgroundColor: theme.colors.border }]} />}
            <View style={styles.content}>
              {/* The label, not the event key: it carries details such as why work is blocked. */}
              <Text style={[theme.type.body, { color: theme.colors.ink }, isLatest && styles.latest]}>
                {event.label || event.event.replace(/_/g, ' ')}
              </Text>
              <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>
                {formatDateTime(event.at, 'en-IN')}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, paddingBottom: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  line: { position: 'absolute', left: 4, top: 18, width: 2, bottom: 0 },
  content: { flex: 1 },
  latest: { fontWeight: '700' },
});

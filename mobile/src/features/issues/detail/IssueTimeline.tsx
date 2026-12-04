/** The issue's steps, oldest first, as the server derives them from its timestamps. */

import { StyleSheet, Text, View } from 'react-native';
import type { IssueTimelineEvent } from '@civic/api-types';

import { formatDateTime } from '../../../utils/dateUtils';
import { detailStyles } from './issueDetail.styles';

export default function IssueTimeline({ events }: { events: IssueTimelineEvent[] }) {
  if (events.length === 0) return null;
  return (
    <View style={detailStyles.section}>
      <Text style={detailStyles.sectionTitle}>Timeline</Text>
      {events.map((event, index) => (
        <View key={`${event.event}-${index}`} style={styles.item}>
          <View style={styles.dot} />
          {index < events.length - 1 && <View style={styles.line} />}
          <View style={styles.content}>
            {/* The label, not the event key: it carries details such as why work is blocked. */}
            <Text style={styles.label}>{event.label || event.event.replace(/_/g, ' ')}</Text>
            <Text style={styles.date}>{formatDateTime(event.at, 'en-IN')}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, paddingBottom: 16 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#1a56db', marginTop: 4 },
  line: { position: 'absolute', left: 5, top: 16, width: 2, height: '100%', backgroundColor: '#dbeafe' },
  content: { flex: 1 },
  label: { fontSize: 14, color: '#111827', fontWeight: '600' },
  date: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
});

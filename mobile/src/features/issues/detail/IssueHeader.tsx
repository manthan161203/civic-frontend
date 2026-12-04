/**
 * The top of the issue screen: the photo, status and type badges, the
 * description and address, the AI results, and where the issue is in its life.
 */

import { StyleSheet, Text, View } from 'react-native';
import AppImage from '../../../components/AppImage';
import Ionicons from '@react-native-vector-icons/ionicons';
import { getImageUrl, getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { BASE_URL } from '../../../api/client';
import { AIClassificationWidget, AIResolutionWidget } from '../../../components/AIInsightWidgets';
import { formatDate } from '../../../utils/dateUtils';
import IssueProgress from './IssueProgress';

const STATUS_COLORS: Record<string, { background: string; text: string }> = {
  open: { background: '#fef3c7', text: '#92400e' },
  assigned: { background: '#ede9fe', text: '#5b21b6' },
  in_progress: { background: '#dbeafe', text: '#1e40af' },
  resolved: { background: '#d1fae5', text: '#065f46' },
  closed: { background: '#f3f4f6', text: '#6b7280' },
};

const PRIORITIES_SHOWN_AS_URGENT = ['high', 'urgent'];

export default function IssueHeader({ issue }: { issue: IssueResponse }) {
  const photoUrl = getImageUrl(issue.before_photos?.[0], BASE_URL);
  const status = STATUS_COLORS[issue.status] || STATUS_COLORS.open;
  const isUrgent = PRIORITIES_SHOWN_AS_URGENT.includes(issue.priority);

  return (
    <>
      {photoUrl && <AppImage source={{ uri: photoUrl }} style={styles.photo} />}
      <View style={styles.section}>
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: status.background }]}>
            <Text style={[styles.statusText, { color: status.text }]}>{issue.status.replace('_', ' ')}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.typeText}>{getIssueTypeLabel(issue.issue_type)}</Text>
          </View>
          {issue.custom_issue_type_label && (
            <View style={[styles.badge, styles.customTypeBadge]}>
              <Text style={[styles.typeText, styles.customTypeText]}>{issue.custom_issue_type_label}</Text>
            </View>
          )}
          <View style={[styles.badge, isUrgent && styles.urgentBadge]}>
            <Text style={[styles.priorityText, isUrgent && styles.urgentText]}>{issue.priority}</Text>
          </View>
          {issue.escalation_level > 0 && (
            <View style={[styles.badge, styles.urgentBadge]}>
              <Text style={[styles.escalationText, styles.urgentText]}>Escalation L{issue.escalation_level}</Text>
            </View>
          )}
        </View>
        <Text style={styles.description}>{issue.description}</Text>
        {issue.address && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#9ca3af" />
            <Text style={styles.locationText}>{issue.address}</Text>
          </View>
        )}
        {/* Both widgets render nothing when the issue has no AI results. */}
        <AIClassificationWidget issue={issue} />
        <AIResolutionWidget issue={issue} />
        <Text style={styles.date}>Reported {formatDate(issue.created_at, 'en-IN')}</Text>
        <IssueProgress status={issue.status} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220 },
  section: { backgroundColor: '#fff', padding: 16 },
  badges: { flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  badge: { backgroundColor: '#f3f4f6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  typeText: { fontSize: 12, color: '#6b7280', textTransform: 'capitalize' },
  customTypeBadge: { backgroundColor: '#ede9fe' },
  customTypeText: { color: '#7c3aed' },
  priorityText: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  escalationText: { fontSize: 11, fontWeight: '700' },
  urgentBadge: { backgroundColor: '#fee2e2' },
  urgentText: { color: '#991b1b' },
  description: { fontSize: 16, color: '#111827', lineHeight: 24, marginBottom: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  locationText: { fontSize: 13, color: '#9ca3af' },
  date: { fontSize: 12, color: '#9ca3af' },
});

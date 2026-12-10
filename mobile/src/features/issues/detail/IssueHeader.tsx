/**
 * What was reported: the photos, the type and priority, the description and place, the
 * AI results, and when it was reported.
 */

import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { formatDate, getImageUrl, getIssueTypeLabel } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { BASE_URL } from '../../../api/client';
import { AIClassificationWidget, AIResolutionWidget } from '../../../components/AIInsightWidgets';
import Pill, { PriorityPill } from '../../../components/ui/Pill';
import { useTheme } from '../../../theme';
import IssuePhotos from './IssuePhotos';

export default function IssueHeader({ issue }: { issue: IssueResponse }) {
  const theme = useTheme();
  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type);
  const photoUrls = (issue.before_photos ?? [])
    .map((path) => getImageUrl(path, BASE_URL))
    .filter((url): url is string => Boolean(url));

  return (
    <>
      <IssuePhotos urls={photoUrls} description={`${typeLabel} photo`} />
      <View style={[styles.section, { backgroundColor: theme.colors.surface, padding: theme.space[4] }]}>
        <View style={[styles.pills, { gap: theme.space[2] }]}>
          <Pill label={typeLabel} tone="primary" accessibilityLabel={`Type: ${typeLabel}`} />
          <PriorityPill priority={issue.priority} />
        </View>
        <Text style={[theme.type.title, styles.description, { color: theme.colors.ink }]}>
          {issue.description}
        </Text>
        {(issue.address || issue.ward) && (
          <View style={[styles.row, { gap: theme.space[1] }]}>
            <Ionicons name="location-outline" size={16} color={theme.colors['ink-muted']} />
            <Text style={[theme.type.body, styles.flex, { color: theme.colors['ink-muted'] }]}>
              {[issue.address, issue.ward].filter(Boolean).join(' · ')}
            </Text>
          </View>
        )}
        <Text style={[theme.type.caption, styles.date, { color: theme.colors['ink-subtle'] }]}>
          Reported {formatDate(issue.created_at, 'en-IN')}
        </Text>
        {/* Both widgets render nothing when the issue has no AI results. */}
        <AIClassificationWidget issue={issue} />
        <AIResolutionWidget issue={issue} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  section: {},
  pills: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  description: { marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  date: { marginTop: 8 },
});

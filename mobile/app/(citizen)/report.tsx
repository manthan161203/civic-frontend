/**
 * Report a problem: what it is, how urgent, where, and photos.
 *
 * The parts of the form live in `src/features/issues/report/`; where the
 * problem is comes from `useReportLocation`, and sending it (online, offline,
 * or after a duplicate check) from `useReportSubmission`.
 */

import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getIssueTypeLabel } from '@civic/domain';
import type { CustomIssueTypeResponse, IssueCreate, IssuePriority, IssueResponse } from '@civic/api-types';

import { issuesApi as legacyIssuesApi } from '../../src/api/issues';
import { issueFeedbackApi } from '../../src/features/issues/feedback/issueFeedback.api';
import DescriptionField from '../../src/features/issues/report/DescriptionField';
import DuplicateSheet from '../../src/features/issues/report/DuplicateSheet';
import IssueTypePicker, {
  findChosenCustomType,
  type IssueTypeChoice,
} from '../../src/features/issues/report/IssueTypePicker';
import PhotoPicker, { type ReportPhoto } from '../../src/features/issues/report/PhotoPicker';
import PriorityPicker from '../../src/features/issues/report/PriorityPicker';
import ReportLocation from '../../src/features/issues/report/ReportLocation';
import { useReportLocation } from '../../src/features/issues/report/useReportLocation';
import { useReportSubmission } from '../../src/features/issues/report/useReportSubmission';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { notify } from '../../src/lib/notify';
import { logger } from '../../src/utils/logger';

const DEFAULT_TYPE: IssueTypeChoice = { issueType: 'pothole', customLabel: '' };
const DEFAULT_PRIORITY: IssuePriority = 'medium';

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isOffline } = useNetworkStatus();
  const location = useReportLocation();
  const submission = useReportSubmission({ isOffline });

  const [typeChoice, setTypeChoice] = useState<IssueTypeChoice>(DEFAULT_TYPE);
  const [customTypes, setCustomTypes] = useState<CustomIssueTypeResponse[]>([]);
  const [priority, setPriority] = useState<IssuePriority>(DEFAULT_PRIORITY);
  const [description, setDescription] = useState('');
  const [landmark, setLandmark] = useState('');
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);

  useEffect(() => {
    legacyIssuesApi
      .getApprovedCustomTypes()
      .then((response) => setCustomTypes(response.data || []))
      .catch((error: unknown) => logger.warn('Report', 'Custom issue types did not load', error));
  }, []);

  const resetForm = () => {
    setTypeChoice(DEFAULT_TYPE);
    setPriority(DEFAULT_PRIORITY);
    setDescription('');
    setLandmark('');
    setPhotos([]);
    location.reset();
  };

  const buildReport = (): IssueCreate | null => {
    if (!description.trim()) {
      notify.error('Describe the issue before sending.');
      return null;
    }
    if (!location.point) {
      notify.warn('Place the pin: use your location, search an address, or tap the map.', 6000);
      return null;
    }
    const customLabel = typeChoice.issueType === 'other' ? typeChoice.customLabel.trim() : '';
    return {
      description: description.trim(),
      issue_type: typeChoice.issueType,
      ...(customLabel ? { custom_issue_type_label: customLabel } : {}),
      priority,
      latitude: location.point.latitude,
      longitude: location.point.longitude,
      address: [location.address.trim(), landmark.trim()].filter(Boolean).join(', ') || undefined,
      ward_id: location.selection.ward?.id ?? null,
      // The server's defaults; the generated type lists them as required.
      severity: null,
      is_sos: false,
    };
  };

  const finish = (outcome: Awaited<ReturnType<typeof submission.send>>) => {
    if (outcome.kind === 'not_sent') return;
    resetForm();
    // `replace`: going back returns to the feed, not to a form holding a report already filed.
    if (outcome.kind === 'reported') router.replace(`/issue/${outcome.issueId}`);
    else router.push('/(citizen)/');
  };

  const submit = async () => {
    const report = buildReport();
    if (report) finish(await submission.submit(report, photos));
  };

  const reportAnyway = async () => {
    const report = buildReport();
    if (report) finish(await submission.send(report, photos));
  };

  /* Opening a similar issue follows it (an upvote) so it shows on the reporter's home feed. */
  const openDuplicate = async (issue: IssueResponse) => {
    submission.dismissDuplicates();
    try {
      await issueFeedbackApi.upvote(issue.id);
    } catch (error) {
      logger.warn('Report', 'Could not follow the similar issue', error);
    }
    router.push(`/issue/${issue.id}`);
  };

  const chosenCustomType = findChosenCustomType(typeChoice, customTypes);

  return (
    // The keyboard would cover the description and address fields without this.
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <IssueTypePicker choice={typeChoice} customTypes={customTypes} onChange={setTypeChoice} />
        <PriorityPicker priority={priority} onChange={setPriority} />
        <DescriptionField description={description} onChange={setDescription} />
        <ReportLocation location={location} landmark={landmark} onLandmarkChange={setLandmark} />
        <PhotoPicker photos={photos} onChange={setPhotos} />

        <TouchableOpacity
          style={[styles.submit, submission.isSubmitting && styles.submitBusy]}
          onPress={submit}
          disabled={submission.isSubmitting}
          accessibilityRole="button"
        >
          {submission.isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit Report</Text>}
        </TouchableOpacity>
      </ScrollView>

      <DuplicateSheet
        duplicates={submission.duplicates}
        typeLabel={chosenCustomType?.label ?? getIssueTypeLabel(typeChoice.issueType)}
        onOpen={openDuplicate}
        onReportAnyway={reportAnyway}
        onCancel={submission.dismissDuplicates}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  container: { flex: 1, backgroundColor: '#f9fafb' },
  submit: { margin: 16, height: 52, backgroundColor: '#1a56db', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  submitBusy: { opacity: 0.6 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

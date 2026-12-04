/**
 * Report a problem, one question per step (Civic Clear principle 1): a photo, the place,
 * the details, then a check of the answers before sending, and a confirmation with a
 * reference number and what happens next.
 *
 * Each step checks its own answers when "Next" is tapped and shows what is missing under
 * the field. Where the problem is comes from `useReportLocation`, and sending it (online,
 * offline, or after a duplicate check) from `useReportSubmission`. Steps swap without an
 * entering animation: on web Reanimated left re-rendering content absolutely positioned.
 */

import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getIssuePriorityLabel, getIssueTypeLabel } from '@civic/domain';
import type { CustomIssueTypeResponse, IssueCreate, IssuePriority, IssueResponse } from '@civic/api-types';

import { issueFeedbackApi } from '../../src/features/issues/feedback/issueFeedback.api';
import { issuesApi } from '../../src/features/issues/issues.api';
import DescriptionField from '../../src/features/issues/report/DescriptionField';
import DuplicateSheet from '../../src/features/issues/report/DuplicateSheet';
import IssueTypePicker, {
  describeIssueTypeChoice,
  findChosenCustomType,
  type IssueTypeChoice,
} from '../../src/features/issues/report/IssueTypePicker';
import PhotoPicker, { type ReportPhoto } from '../../src/features/issues/report/PhotoPicker';
import PriorityPicker from '../../src/features/issues/report/PriorityPicker';
import ReportConfirmation, { type ReportOutcome } from '../../src/features/issues/report/ReportConfirmation';
import ReportLocation from '../../src/features/issues/report/ReportLocation';
import ReportReview, { type ReviewRow } from '../../src/features/issues/report/ReportReview';
import ReportStepper from '../../src/features/issues/report/ReportStepper';
import { useReportLocation } from '../../src/features/issues/report/useReportLocation';
import { useReportSubmission } from '../../src/features/issues/report/useReportSubmission';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { haptics } from '../../src/lib/haptics';
import { useTheme } from '../../src/theme';
import { logger } from '../../src/utils/logger';

const STEPS = ['Photo', 'Place', 'Details', 'Check'] as const;
const PHOTO_STEP = 0;
const PLACE_STEP = 1;
const DETAILS_STEP = 2;
const CHECK_STEP = 3;

const DEFAULT_TYPE: IssueTypeChoice = { issueType: 'pothole', customLabel: '' };
const DEFAULT_PRIORITY: IssuePriority = 'medium';

interface StepErrors {
  place?: string;
  description?: string;
  customLabel?: string;
}

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const theme = useTheme();
  const { isOffline } = useNetworkStatus();
  const location = useReportLocation();
  const submission = useReportSubmission({ isOffline });
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [stepIndex, setStepIndex] = useState(PHOTO_STEP);
  const [errors, setErrors] = useState<StepErrors>({});
  const [outcome, setOutcome] = useState<ReportOutcome | null>(null);
  const [typeChoice, setTypeChoice] = useState<IssueTypeChoice>(DEFAULT_TYPE);
  const [customTypes, setCustomTypes] = useState<CustomIssueTypeResponse[]>([]);
  const [priority, setPriority] = useState<IssuePriority>(DEFAULT_PRIORITY);
  const [description, setDescription] = useState('');
  const [landmark, setLandmark] = useState('');
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);

  useEffect(() => {
    issuesApi
      .listCustomTypes()
      .then(setCustomTypes)
      .catch((error: unknown) => logger.warn('Report', 'Custom issue types did not load', error));
  }, []);

  const goToStep = (nextIndex: number) => {
    setStepIndex(nextIndex);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const resetForm = () => {
    setTypeChoice(DEFAULT_TYPE);
    setPriority(DEFAULT_PRIORITY);
    setDescription('');
    setLandmark('');
    setPhotos([]);
    setErrors({});
    location.reset();
    goToStep(PHOTO_STEP);
  };

  /** What is missing on the step, so "Next" can stop there and say so. */
  const findStepErrors = (index: number): StepErrors => {
    if (index === PLACE_STEP && !location.point) {
      return { place: 'Place the pin: use your location, search an address, or tap the map.' };
    }
    if (index === DETAILS_STEP) {
      const found: StepErrors = {};
      if (!description.trim()) found.description = 'Say what is wrong before going on.';
      if (typeChoice.issueType === 'other' && !typeChoice.customLabel.trim()) {
        found.customLabel = 'Name the kind of problem, or pick one above.';
      }
      return found;
    }
    return {};
  };

  const next = () => {
    const found = findStepErrors(stepIndex);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      haptics.error();
      return;
    }
    goToStep(stepIndex + 1);
  };

  const buildReport = (): IssueCreate | null => {
    if (!location.point) return null;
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

  const finish = (sent: Awaited<ReturnType<typeof submission.send>>) => {
    if (sent.kind === 'not_sent') return;
    haptics.success();
    setOutcome(sent);
  };

  const send = async () => {
    const report = buildReport();
    if (report) finish(await submission.submit(report, photos));
  };

  const reportAnyway = async () => {
    const report = buildReport();
    if (report) finish(await submission.send(report, photos));
  };

  /* Following a similar issue (an upvote) shows it on the reporter's home feed. */
  const openDuplicate = async (issue: IssueResponse) => {
    submission.dismissDuplicates();
    try {
      await issueFeedbackApi.upvote(issue.id);
    } catch (error) {
      logger.warn('Report', 'Could not follow the similar issue', error);
    }
    resetForm();
    router.push(`/issue/${issue.id}`);
  };

  const chosenCustomType = findChosenCustomType(typeChoice, customTypes);

  if (outcome) {
    return (
      <ReportConfirmation
        outcome={outcome}
        onOpenReport={(issueId) => {
          setOutcome(null);
          resetForm();
          // `replace`: going back returns to the feed, not to a form for a report already filed.
          router.replace(`/issue/${issueId}`);
        }}
        onReportAnother={() => {
          setOutcome(null);
          resetForm();
        }}
        onGoHome={() => {
          setOutcome(null);
          resetForm();
          router.push('/(citizen)/');
        }}
      />
    );
  }

  const reviewRows: ReviewRow[] = [
    { label: 'Place', value: [location.address.trim(), landmark.trim()].filter(Boolean).join(', ') || 'The pin on the map', stepIndex: PLACE_STEP },
    { label: 'Ward', value: location.selection.ward?.name ?? 'Not chosen', stepIndex: PLACE_STEP },
    { label: 'Kind of problem', value: describeIssueTypeChoice(typeChoice), stepIndex: DETAILS_STEP },
    { label: 'How urgent', value: getIssuePriorityLabel(priority), stepIndex: DETAILS_STEP },
    { label: 'What is wrong', value: description.trim(), stepIndex: DETAILS_STEP },
  ];
  const isLastStep = stepIndex === CHECK_STEP;

  return (
    // The keyboard would cover the description and address fields without this.
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      <ReportStepper steps={STEPS} currentIndex={stepIndex} />
      <ScrollView
        ref={scrollRef}
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {stepIndex === PHOTO_STEP && <PhotoPicker photos={photos} onChange={setPhotos} />}
        {stepIndex === PLACE_STEP && (
          <ReportLocation location={location} landmark={landmark} onLandmarkChange={setLandmark} error={errors.place} />
        )}
        {stepIndex === DETAILS_STEP && (
          <>
            <IssueTypePicker
              choice={typeChoice}
              customTypes={customTypes}
              onChange={(choice) => {
                setTypeChoice(choice);
                setErrors(({ customLabel: _cleared, ...rest }) => rest);
              }}
              error={errors.customLabel}
            />
            <PriorityPicker priority={priority} onChange={setPriority} />
            <DescriptionField
              description={description}
              onChange={(text) => {
                setDescription(text);
                setErrors(({ description: _cleared, ...rest }) => rest);
              }}
              error={errors.description}
            />
          </>
        )}
        {isLastStep && (
          <ReportReview rows={reviewRows} photos={photos} photoStepIndex={PHOTO_STEP} onChange={goToStep} />
        )}
        {isLastStep && isOffline && (
          <Text style={[theme.type.body, styles.offline, { color: theme.colors.warning }]}>
            You are offline. The report is kept on your phone and sent when you reconnect.
          </Text>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: 12 + insets.bottom,
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.divider,
          },
        ]}
      >
        {stepIndex > PHOTO_STEP && (
          <Pressable
            onPress={() => goToStep(stepIndex - 1)}
            style={({ pressed }) => [
              styles.button,
              styles.back,
              { borderColor: theme.colors['border-strong'], borderRadius: theme.radius.lg },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Back to ${STEPS[stepIndex - 1].toLowerCase()}`}
          >
            <Text style={[theme.type.label, { color: theme.colors.ink }]}>Back</Text>
          </Pressable>
        )}
        <Pressable
          onPress={isLastStep ? send : next}
          disabled={submission.isSubmitting}
          style={({ pressed }) => [
            styles.button,
            styles.forward,
            { backgroundColor: theme.colors.primary, borderRadius: theme.radius.lg },
            (pressed || submission.isSubmitting) && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ busy: submission.isSubmitting, disabled: submission.isSubmitting }}
        >
          <Text style={[theme.type.label, styles.bold, { color: theme.colors['on-primary'] }]}>
            {isLastStep
              ? submission.isSubmitting
                ? 'Sending…'
                : 'Send report'
              : stepIndex === PHOTO_STEP && photos.length === 0
                ? 'Skip photo'
                : 'Next'}
          </Text>
        </Pressable>
      </View>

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
  content: { padding: 16 },
  offline: { marginTop: 12 },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  button: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  back: { flex: 1, borderWidth: 1 },
  forward: { flex: 2 },
  bold: { fontWeight: '700' },
  pressed: { opacity: 0.75 },
});

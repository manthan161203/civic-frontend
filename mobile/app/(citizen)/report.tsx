/**
 * Report a problem, one question per step (design principle 1): a photo, the place,
 * the details, then a check of the answers before sending, and a confirmation with a
 * reference number and what happens next.
 *
 * Each step checks its own answers when "Next" is tapped and shows what is missing under
 * the field. Where the problem is comes from `useReportLocation`, and sending it (online,
 * offline, or after a duplicate check) from `useReportSubmission`. Steps swap without an
 * entering animation: on web Reanimated left re-rendering content absolutely positioned.
 *
 * The flow is full screen (the tab bar hides here), so it has its own close button, which goes
 * back to home and keeps what was entered.
 */

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getIssuePriorityLabel, getIssueTypeLabel } from '@civic/domain';
import type { CustomIssueTypeResponse, IssueCreate, IssuePriority, IssueResponse } from '@civic/api-types';

import Button from '../../src/components/ui/Button';
import Icon from '../../src/components/ui/Icon';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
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
import { useTheme, withAlpha } from '../../src/theme';
import { logger } from '../../src/utils/logger';
import { useLanguage, useT } from '@/i18n';

/** The steps in order, as keys: the stepper shows them in the app's language. */
const STEP_KEYS = [
  'citizen.report.stepPhoto',
  'citizen.report.stepPlace',
  'citizen.report.stepDetails',
  'citizen.report.stepCheck',
] as const;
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

/** Space kept between the focused field and the keyboard. */
const KEYBOARD_GAP = 24;

export default function ReportScreen() {
  const language = useLanguage();
  const t = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const theme = useTheme();
  const { isOffline } = useNetworkStatus();
  const location = useReportLocation();
  const submission = useReportSubmission({ isOffline });
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);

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
      return { place: t('citizen.report.placeRequired') };
    }
    if (index === DETAILS_STEP) {
      const found: StepErrors = {};
      if (!description.trim()) found.description = t('citizen.report.descriptionRequired');
      if (typeChoice.issueType === 'other' && !typeChoice.customLabel.trim()) {
        found.customLabel = t('citizen.report.customLabelRequired');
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

  /* confirmedNotDuplicate: the citizen saw the similar reports and said theirs differs. */
  const buildReport = (confirmedNotDuplicate = false): IssueCreate | null => {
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
      confirmed_not_duplicate: confirmedNotDuplicate,
    };
  };

  const finish = (sent: Awaited<ReturnType<typeof submission.send>>) => {
    if (sent.kind === 'not_sent') {
      // A place no ward covers is refused (422): back to the Place step, with the reason there.
      if (sent.placeError) {
        haptics.error();
        setErrors({ place: sent.placeError });
        goToStep(PLACE_STEP);
      }
      return;
    }
    haptics.success();
    setOutcome(sent);
  };

  const send = async () => {
    const report = buildReport();
    if (report) finish(await submission.submit(report, photos));
  };

  const reportAnyway = async () => {
    const report = buildReport(true);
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

  const steps = STEP_KEYS.map((key) => t(key));
  const reviewRows: ReviewRow[] = [
    {
      label: t('citizen.report.reviewPlace'),
      value: [location.address.trim(), landmark.trim()].filter(Boolean).join(', ') || t('citizen.report.reviewPinOnly'),
      stepIndex: PLACE_STEP,
    },
    {
      label: t('citizen.report.reviewWard'),
      value: location.selection.ward?.name ?? t('citizen.report.reviewWardMissing'),
      stepIndex: PLACE_STEP,
    },
    { label: t('citizen.report.reviewType'), value: describeIssueTypeChoice(typeChoice), stepIndex: DETAILS_STEP },
    { label: t('citizen.report.reviewPriority'), value: getIssuePriorityLabel(priority, language), stepIndex: DETAILS_STEP },
    { label: t('citizen.report.reviewDescription'), value: description.trim(), stepIndex: DETAILS_STEP },
  ];
  const isLastStep = stepIndex === CHECK_STEP;

  const forwardLabel = isLastStep
    ? t('citizen.report.send')
    : stepIndex === PHOTO_STEP && photos.length === 0
      ? t('citizen.report.skipPhoto')
      : t('common.actions.next');

  return (
    // The keyboard would cover the description and address fields without the scroll view
    // below, which moves the focused field above it (keyboard-controller, Android included).
    <View style={[styles.fill, { backgroundColor: theme.colors.canvas }]}>
      <ScreenHeader
        variant="surface"
        title={t('nav.citizenTabs.reportAccessibility')}
        onBack={() => router.push('/(citizen)/')}
        backIcon="close"
        backLabel={t('citizen.report.closeLabel')}
      >
        <ReportStepper steps={steps} currentIndex={stepIndex} />
      </ScreenHeader>
      <KeyboardAwareScrollView
        ref={scrollRef}
        bottomOffset={KEYBOARD_GAP}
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
          <View style={[styles.offline, { backgroundColor: theme.colors['warning-soft'], borderRadius: theme.radius.md }]}>
            <Icon name="cloud-off" size={18} color={theme.colors['warning-strong']} />
            <Text style={[theme.type.body, styles.fill, { color: theme.colors['warning-strong'] }]}>
              {t('citizen.report.offlineNotice')}
            </Text>
          </View>
        )}
      </KeyboardAwareScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: 12 + insets.bottom,
            backgroundColor: withAlpha(theme.colors.surface, FOOTER_ALPHA),
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        {stepIndex > PHOTO_STEP && (
          <Button
            variant="secondary"
            size="lg"
            onPress={() => goToStep(stepIndex - 1)}
            style={styles.back}
            accessibilityLabel={t('citizen.report.backToStep', { step: steps[stepIndex - 1] })}
          >
            {t('common.actions.back')}
          </Button>
        )}
        <Button
          size="lg"
          onPress={isLastStep ? send : next}
          isLoading={submission.isSubmitting}
          loadingText={t('citizen.report.sending')}
          trailingIcon={isLastStep ? 'send' : 'arrow-right'}
          style={styles.forward}
        >
          {forwardLabel}
        </Button>
      </View>

      <DuplicateSheet
        duplicates={submission.duplicates}
        typeLabel={chosenCustomType?.label ?? getIssueTypeLabel(typeChoice.issueType, language)}
        onOpen={openDuplicate}
        onReportAnyway={reportAnyway}
        onCancel={submission.dismissDuplicates}
      />
    </View>
  );
}

const FOOTER_ALPHA = 0.96;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16 },
  offline: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, marginTop: 12 },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  back: { flex: 1 },
  forward: { flex: 2 },
});

/**
 * One issue: what was reported, where it stands, and what the reader can do
 * about it. Loading and every action live in `useIssueDetail`; the parts of
 * the screen and the action sheets live in `src/features/issues/detail/`.
 *
 * The photos are the hero; the content rises over them as a sheet; save,
 * comment and upvote stay in a bar at the bottom; back, report and share sit in
 * a solid bar at the top that the content scrolls beneath (IssueTopBar). The
 * stack's own header is hidden here, so this screen draws its own back button.
 */

import { useEffect, useRef, useState } from 'react';
import { RefreshControl, Share, StyleSheet, View, type TextInputInstance } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { Stack, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getImageUrl, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

import { BASE_URL } from '../../src/api/client';
import ErrorState from '../../src/components/ErrorState';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import ActionBar from '../../src/features/issues/detail/ActionBar';
import CommentsSection from '../../src/features/issues/detail/CommentsSection';
import ComplaintModal from '../../src/features/issues/detail/ComplaintModal';
import DisputeModal from '../../src/features/issues/detail/DisputeModal';
import DisputeSection from '../../src/features/issues/detail/DisputeSection';
import FlagModal from '../../src/features/issues/detail/FlagModal';
import IssueDetailSkeleton, { HERO_HEIGHT, SHEET_OVERLAP } from '../../src/features/issues/detail/IssueDetailSkeleton';
import IssueFacts from '../../src/features/issues/detail/IssueFacts';
import IssueHeader from '../../src/features/issues/detail/IssueHeader';
import IssuePhotos from '../../src/features/issues/detail/IssuePhotos';
import IssueStatusCard from '../../src/features/issues/detail/IssueStatusCard';
import IssueTopBar, { TOP_BAR_CONTENT_HEIGHT } from '../../src/features/issues/detail/IssueTopBar';
import ResolutionSection from '../../src/features/issues/detail/ResolutionSection';
import RatingSection from '../../src/features/issues/detail/RatingSection';
import ResolvedActions from '../../src/features/issues/detail/ResolvedActions';
import SurveyModal from '../../src/features/issues/detail/SurveyModal';
import SurveySummary from '../../src/features/issues/detail/SurveySummary';
import { useIssueDetail, type FlagTarget } from '../../src/features/issues/detail/useIssueDetail';
import { useStatusBarStyle } from '../../src/lib/useStatusBarStyle';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';
import { useLanguage, useT } from '@/i18n';

type OpenSheet = 'flag' | 'dispute' | 'survey' | 'complaint' | null;

const ISSUE_FLAG: FlagTarget = { kind: 'issue' };

/** Notifications deep-link here with `?action=` to open one of the sheets. */
const SHEETS_FROM_LINKS: readonly OpenSheet[] = ['flag', 'dispute', 'survey', 'complaint'];

const FINISHED_STATUSES = ['resolved', 'closed'];
const SCROLL_MARGIN = 12;
const HIDDEN_HEADER = { headerShown: false } as const;

export default function IssueDetailScreen() {
  const t = useT();
  const language = useLanguage();
  const { id, action } = useLocalSearchParams<{ id: string; action?: string }>();
  const navigation = useNavigation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const theme = useTheme();
  const detail = useIssueDetail(id);
  const { issue } = detail;
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [flagTarget, setFlagTarget] = useState<FlagTarget | null>(null);
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const commentInputRef = useRef<TextInputInstance>(null);
  const sheetY = useRef(0);
  const commentsY = useRef(0);
  const [topBarHeight, setTopBarHeight] = useState(insets.top + TOP_BAR_CONTENT_HEIGHT);

  const photoUrls = (issue?.before_photos ?? [])
    .map((path) => getImageUrl(path, BASE_URL))
    .filter((url): url is string => Boolean(url));
  const hasHero = photoUrls.length > 0;
  // The top bar is solid, photo or not, so the clock stays dark on it.
  useStatusBarStyle('dark');

  useEffect(() => {
    if (!issue) return;
    // A custom type is filed as `other`; its own label says more than "Other". The header is
    // hidden, but the title still names the browser tab on the web.
    navigation.setOptions({
      title: issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language) || t('nav.screens.issueDetails'),
    });
  }, [navigation, issue, language, t]);

  const hasIssue = !!issue;
  useEffect(() => {
    const linkedSheet = SHEETS_FROM_LINKS.find((sheet) => sheet === action);
    if (!linkedSheet || !hasIssue) return;
    if (linkedSheet === 'flag') setFlagTarget(ISSUE_FLAG);
    else setOpenSheet(linkedSheet);
  }, [action, hasIssue]);

  // The stack header used to provide Back; a screen opened from a notification has nothing
  // to go back to, so it goes home instead.
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (detail.isLoading) {
    return (
      <>
        <Stack.Screen options={HIDDEN_HEADER} />
        <IssueDetailSkeleton
          topBar={<IssueTopBar title={t('issue.detail.screenTitle')} onBack={goBack} onHeightChange={setTopBarHeight} />}
          topBarHeight={topBarHeight}
        />
      </>
    );
  }

  if (!issue) {
    return (
      <View style={[styles.fill, { backgroundColor: theme.colors.canvas }]}>
        <Stack.Screen options={HIDDEN_HEADER} />
        <ScreenHeader title={t('issue.detail.screenTitle')} onBack={goBack} />
        <ErrorState error={detail.loadError} onRetry={detail.retry} />
      </View>
    );
  }

  const closeSheet = () => setOpenSheet(null);
  const share = async () => {
    try {
      await Share.share({
        message: t('issue.detail.shareMessage', {
          description: issue.description,
          status: getIssueStatusLabel(issue.status, language),
          location: issue.address || issue.ward || t('issue.detail.shareNoLocation'),
        }),
        title: t('issue.detail.shareTitle', { type: getIssueTypeLabel(issue.issue_type, language) }),
      });
    } catch {
      // Dismissing the share sheet is not an error worth telling anyone about.
    }
  };

  const goToComments = () => {
    scrollRef.current?.scrollTo({ y: Math.max(0, sheetY.current + commentsY.current - SCROLL_MARGIN), animated: true });
    commentInputRef.current?.focus();
  };

  const isReporter = user?.id === issue.reporter_id;
  // Workers and admins see the AI's full verdict on the after-photo; citizens one plain line.
  const isStaff = !!user && user.role !== 'citizen';
  const isFinished = FINISHED_STATUSES.includes(issue.status);
  const workerId = issue.assigned_worker_id;
  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language);

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.canvas }]}>
      <Stack.Screen options={HIDDEN_HEADER} />
      {/* The comment box is near the end of the page: while typing, the page scrolls it and its
          Send button above the keyboard, which covers the action bar (keyboard-controller). */}
      <View style={styles.fill}>
        <KeyboardAwareScrollView
          ref={scrollRef}
          bottomOffset={COMMENT_KEYBOARD_GAP}
          style={styles.fill}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={detail.isRefreshing}
              onRefresh={detail.refresh}
              tintColor={theme.colors.primary}
              progressViewOffset={topBarHeight}
            />
          }
        >
          <View style={{ height: topBarHeight }} />
          {hasHero ? (
            <View style={{ height: HERO_HEIGHT, backgroundColor: theme.colors.ink }}>
              <IssuePhotos
                urls={photoUrls}
                description={t('issue.detail.photoDescription', { type: typeLabel })}
                height={HERO_HEIGHT}
                counterOffset={SHEET_OVERLAP + 12}
              />
            </View>
          ) : null}

          <View
            style={[
              styles.sheet,
              { backgroundColor: theme.colors.canvas },
              hasHero && {
                marginTop: -SHEET_OVERLAP,
                borderTopLeftRadius: SHEET_OVERLAP,
                borderTopRightRadius: SHEET_OVERLAP,
              },
            ]}
            onLayout={(event) => {
              sheetY.current = event.nativeEvent.layout.y;
            }}
          >
            <IssueHeader issue={issue} isStaff={isStaff} isReporter={isReporter} />
            <IssueFacts issue={issue} />

            <IssueStatusCard issue={issue} timeline={detail.timeline} />

            <ResolutionSection issue={issue} />

            {issue.latest_dispute ? <DisputeSection dispute={issue.latest_dispute} isOwnDispute={!isStaff} /> : null}

            {isFinished && (
              <ResolvedActions
                isReporter={isReporter}
                canDispute={issue.status === 'resolved'}
                canAnswerSurvey={!detail.survey}
                canReportWorker={!!workerId && isReporter}
                isReopening={detail.isReopening}
                onDispute={() => setOpenSheet('dispute')}
                onSurvey={() => setOpenSheet('survey')}
                onReportWorker={() => setOpenSheet('complaint')}
                onReopen={detail.reopen}
              />
            )}

            {detail.survey && <SurveySummary survey={detail.survey} />}

            {isReporter && isFinished && (
              <RatingSection rating={issue.citizen_rating} isSubmitting={detail.isRating} onRate={detail.rate} />
            )}

            <View
              onLayout={(event) => {
                commentsY.current = event.nativeEvent.layout.y;
              }}
            >
              <CommentsSection
                threads={detail.threads}
                isLoading={detail.isCommentsLoading}
                loadError={detail.commentsLoadError}
                user={user}
                onPost={detail.postComment}
                onReport={(commentId) => setFlagTarget({ kind: 'comment', commentId })}
                onDelete={detail.deleteComment}
                inputRef={commentInputRef}
              />
            </View>
          </View>
        </KeyboardAwareScrollView>

        <ActionBar
          upvoteCount={issue.upvote_count || 0}
          isUpvoted={detail.isUpvoted}
          isBookmarked={detail.isBookmarked}
          onUpvote={detail.toggleUpvote}
          onBookmark={detail.toggleBookmark}
          onComment={goToComments}
          bottomInset={insets.bottom}
          isFinished={isFinished}
        />
      </View>

      <IssueTopBar
        title={typeLabel}
        onBack={goBack}
        onFlag={() => setFlagTarget(ISSUE_FLAG)}
        onShare={share}
        onHeightChange={setTopBarHeight}
      />

      <FlagModal target={flagTarget} onClose={() => setFlagTarget(null)} onSubmit={detail.flag} />
      <DisputeModal isVisible={openSheet === 'dispute'} onClose={closeSheet} onSubmit={detail.dispute} />
      <SurveyModal isVisible={openSheet === 'survey'} onClose={closeSheet} onSubmit={detail.submitSurvey} />
      {workerId && (
        <ComplaintModal
          isVisible={openSheet === 'complaint'}
          issueId={issue.id}
          onClose={closeSheet}
          onSubmit={detail.fileComplaint}
        />
      )}
    </View>
  );
}

/** Space between the comment box and the keyboard, so the box's border and shadow show. */
const COMMENT_KEYBOARD_GAP = 16;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingBottom: 24 },
  sheet: { paddingHorizontal: 16, paddingTop: 20 },
});

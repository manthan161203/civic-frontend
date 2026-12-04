/**
 * One issue: what was reported, where it stands, and what the reader can do
 * about it. Loading and every action live in `useIssueDetail`; the parts of
 * the screen and the action sheets live in `src/features/issues/detail/`.
 */

import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

import ErrorState from '../../src/components/ErrorState';
import ActionBar from '../../src/features/issues/detail/ActionBar';
import CommentsSection from '../../src/features/issues/detail/CommentsSection';
import ComplaintModal from '../../src/features/issues/detail/ComplaintModal';
import DisputeModal from '../../src/features/issues/detail/DisputeModal';
import FlagModal from '../../src/features/issues/detail/FlagModal';
import IssueDetailSkeleton from '../../src/features/issues/detail/IssueDetailSkeleton';
import IssueHeader from '../../src/features/issues/detail/IssueHeader';
import IssueStatusCard from '../../src/features/issues/detail/IssueStatusCard';
import ResolutionSection from '../../src/features/issues/detail/ResolutionSection';
import RatingSection from '../../src/features/issues/detail/RatingSection';
import ResolvedActions from '../../src/features/issues/detail/ResolvedActions';
import SurveyModal from '../../src/features/issues/detail/SurveyModal';
import SurveySummary from '../../src/features/issues/detail/SurveySummary';
import { useIssueDetail, type FlagTarget } from '../../src/features/issues/detail/useIssueDetail';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';

type OpenSheet = 'flag' | 'dispute' | 'survey' | 'complaint' | null;

const ISSUE_FLAG: FlagTarget = { kind: 'issue' };

/** Notifications deep-link here with `?action=` to open one of the sheets. */
const SHEETS_FROM_LINKS: readonly OpenSheet[] = ['flag', 'dispute', 'survey', 'complaint'];

const FINISHED_STATUSES = ['resolved', 'closed'];

export default function IssueDetailScreen() {
  const { id, action } = useLocalSearchParams<{ id: string; action?: string }>();
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const theme = useTheme();
  const detail = useIssueDetail(id);
  const { issue } = detail;
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [flagTarget, setFlagTarget] = useState<FlagTarget | null>(null);

  useEffect(() => {
    if (!issue) return;
    // A custom type is filed as `other`; its own label says more than "Other".
    navigation.setOptions({
      title: issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type) || 'Issue Details',
    });
  }, [navigation, issue]);

  const hasIssue = !!issue;
  useEffect(() => {
    const linkedSheet = SHEETS_FROM_LINKS.find((sheet) => sheet === action);
    if (!linkedSheet || !hasIssue) return;
    if (linkedSheet === 'flag') setFlagTarget(ISSUE_FLAG);
    else setOpenSheet(linkedSheet);
  }, [action, hasIssue]);

  if (detail.isLoading) {
    return <IssueDetailSkeleton />;
  }

  if (!issue) {
    return <ErrorState error={detail.loadError} onRetry={detail.retry} />;
  }

  const closeSheet = () => setOpenSheet(null);
  const share = async () => {
    try {
      await Share.share({
        message: `Civic Issue: ${issue.description}\nStatus: ${getIssueStatusLabel(issue.status)}\nLocation: ${issue.address || issue.ward || 'N/A'}`,
        title: `Civic Issue - ${getIssueTypeLabel(issue.issue_type)}`,
      });
    } catch {
      // Dismissing the share sheet is not an error worth telling anyone about.
    }
  };

  const isReporter = user?.id === issue.reporter_id;
  const isFinished = FINISHED_STATUSES.includes(issue.status);
  const workerId = issue.assigned_worker_id;

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
        refreshControl={
          <RefreshControl refreshing={detail.isRefreshing} onRefresh={detail.refresh} tintColor={theme.colors.primary} />
        }
      >
        <IssueHeader issue={issue} />

        <ActionBar
          upvoteCount={issue.upvote_count || 0}
          isUpvoted={detail.isUpvoted}
          isBookmarked={detail.isBookmarked}
          onUpvote={detail.toggleUpvote}
          onBookmark={detail.toggleBookmark}
          onFlag={() => setFlagTarget(ISSUE_FLAG)}
          onShare={share}
        />

        <IssueStatusCard issue={issue} timeline={detail.timeline} />

        <ResolutionSection issue={issue} />

        {isFinished && (
          <ResolvedActions
            isReporter={isReporter}
            canDispute={issue.status === 'resolved'}
            canAnswerSurvey={!detail.survey}
            canReportWorker={!!workerId && (isReporter || user?.role === 'citizen')}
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

        <CommentsSection
          threads={detail.threads}
          isLoading={detail.isCommentsLoading}
          loadError={detail.commentsLoadError}
          user={user}
          onPost={detail.postComment}
          onReport={(commentId) => setFlagTarget({ kind: 'comment', commentId })}
          onDelete={detail.deleteComment}
        />

        <View style={styles.bottomSpace} />
      </ScrollView>

      <FlagModal target={flagTarget} onClose={() => setFlagTarget(null)} onSubmit={detail.flag} />
      <DisputeModal isVisible={openSheet === 'dispute'} onClose={closeSheet} onSubmit={detail.dispute} />
      <SurveyModal isVisible={openSheet === 'survey'} onClose={closeSheet} onSubmit={detail.submitSurvey} />
      {workerId && (
        <ComplaintModal
          isVisible={openSheet === 'complaint'}
          workerId={workerId}
          issueId={issue.id}
          onClose={closeSheet}
          onSubmit={detail.fileComplaint}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottomSpace: { height: 32 },
});

/**
 * Everything the issue screen shows and does: the issue, its timeline, comments and
 * survey, and each action a reader can take.
 *
 * The issue, timeline and comments are TanStack queries, so the screen shows what is
 * cached at once and every part refreshes when the screen gains focus again. Upvote
 * and bookmark change the cached issue before the server answers and put it back if
 * the request fails (`issueFeedback.queries.ts`); whether the reader has bookmarked the
 * issue comes with the issue (`user_bookmarked`), not from a list of bookmarks.
 *
 * Actions that a sheet submits resolve to whether they succeeded, so the sheet stays
 * open with what was typed when they fail.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toApiError } from '@civic/api-client';
import type {
  FlagReason,
  IssueCommentResponse,
  IssueResponse,
  SurveyCreateRequest,
  SurveyResponse,
  WorkerComplaintCreateRequest,
} from '@civic/api-types';

import { t } from '@/i18n';

import { workerComplaintsApi } from '../../workers/workerComplaints.api';
import { haptics } from '../../../lib/haptics';
import { confirm, notify, notifyError } from '../../../lib/notify';
import { logger } from '../../../utils/logger';
import { issuesApi } from '../issues.api';
import { issueKeys, useIssue, useIssueTimeline } from '../issues.queries';
import {
  issueFeedbackKeys,
  useBookmarkToggle,
  useDeleteComment,
  useFlag,
  useIssueComments,
  usePostComment,
  useUpvoteToggle,
} from '../feedback/issueFeedback.queries';
import { issueFeedbackApi } from '../feedback/issueFeedback.api';

export type CommentThread = IssueCommentResponse;
export type CommentsLoadError = 'forbidden' | 'failed';

/** What a report is about: the issue itself, or one of its comments. */
export type FlagTarget = { kind: 'issue' } | { kind: 'comment'; commentId: string };

const FINISHED_STATUSES = ['resolved', 'closed'];

const surveyKeyFor = (issueId: string) => ['issues', 'survey', issueId] as const;
const REOPENING_RATING = 1;

export function useIssueDetail(issueId: string) {
  const queryClient = useQueryClient();
  const issueQuery = useIssue(issueId);
  const timelineQuery = useIssueTimeline(issueId);
  const commentsQuery = useIssueComments(issueId);
  const upvote = useUpvoteToggle(issueId);
  const bookmark = useBookmarkToggle(issueId);
  const postCommentMutation = usePostComment(issueId);
  const deleteCommentMutation = useDeleteComment(issueId);
  const flagMutation = useFlag(issueId);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isReopening, setIsReopening] = useState(false);
  const [isRating, setIsRating] = useState(false);

  const issue = issueQuery.data ?? null;
  const status = issue?.status;

  // The survey is asked for once the issue is finished.
  const isFinished = !!status && FINISHED_STATUSES.includes(status);
  const surveyKey = surveyKeyFor(issueId);
  const surveyQuery = useQuery({
    queryKey: surveyKey,
    // No survey yet is a 404, which the screen shows as "answer the survey".
    queryFn: (): Promise<SurveyResponse | null> => issueFeedbackApi.getSurvey(issueId).catch(() => null),
    enabled: isFinished,
  });
  const survey = isFinished ? (surveyQuery.data ?? null) : null;

  // Invalidating by key refetches only the queries in use, so the survey is asked for only
  // once the issue is finished. Depending on the query objects instead would give a new
  // callback every render, and the focus effect below would refetch in a loop.
  const refetchAll = useCallback(
    () =>
      Promise.all(
        [issueKeys.detail(issueId), issueKeys.timeline(issueId), issueFeedbackKeys.comments(issueId), surveyKeyFor(issueId)].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
    [queryClient, issueId],
  );

  // Opening the screen fetches through the queries; returning to it refreshes them, so
  // changes made elsewhere show.
  const hasFocusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedBefore.current) refetchAll();
      hasFocusedBefore.current = true;
    }, [refetchAll]),
  );

  const refresh = async () => {
    setIsRefreshing(true);
    await refetchAll();
    setIsRefreshing(false);
  };

  const retry = async () => {
    await refetchAll();
  };

  const commentsError = commentsQuery.error ? toApiError(commentsQuery.error) : null;
  useEffect(() => {
    if (commentsQuery.error) logger.warn('IssueDetail', 'Comments failed to load', toApiError(commentsQuery.error));
  }, [commentsQuery.error]);
  const commentsLoadError: CommentsLoadError | null = commentsError
    ? commentsError.isForbidden
      ? 'forbidden'
      : 'failed'
    : null;

  const toggleUpvote = () => {
    if (!issue) return;
    const shouldUpvote = !issue.user_upvoted;
    haptics.tap();
    upvote.mutate(shouldUpvote, {
      onError: (error) =>
        notifyError(error, shouldUpvote ? t('issue.detail.toasts.upvoteAddFailed') : t('issue.detail.toasts.upvoteRemoveFailed')),
    });
  };

  const toggleBookmark = () => {
    if (!issue) return;
    const shouldBookmark = !issue.user_bookmarked;
    haptics.tap();
    bookmark.mutate(shouldBookmark, {
      onError: (error) =>
        notifyError(error, shouldBookmark ? t('issue.detail.toasts.saveFailed') : t('issue.detail.toasts.unsaveFailed')),
    });
  };

  const postComment = async (text: string, parentId: string | null): Promise<boolean> => {
    try {
      await postCommentMutation.mutateAsync({ body: text, parent_id: parentId, is_internal: false });
      haptics.success();
      return true;
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.commentPostFailed'));
      return false;
    }
  };

  /* Still a blocking dialog: it destroys something the user wrote, and there is no undo. */
  const deleteComment = async (commentId: string) => {
    const isConfirmed = await confirm({
      title: t('issue.detail.toasts.deleteCommentTitle'),
      message: t('issue.detail.toasts.deleteCommentMessage'),
      confirmLabel: t('common.actions.delete'),
      destructive: true,
    });
    if (!isConfirmed) return;
    try {
      await deleteCommentMutation.mutateAsync(commentId);
      notify.success(t('issue.detail.toasts.commentDeleted'));
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.commentDeleteFailed'));
    }
  };

  const flag = async (target: FlagTarget, reason: FlagReason, details: string): Promise<boolean> => {
    try {
      await flagMutation.mutateAsync({
        reason,
        details: details || null,
        comment_id: target.kind === 'comment' ? target.commentId : null,
      });
      notify.success(t('issue.detail.toasts.reported'));
      return true;
    } catch (error) {
      if (toApiError(error).status === 409) {
        notify.info(t('issue.detail.toasts.alreadyReported'));
        return true;
      }
      notifyError(error, t('issue.detail.toasts.reportFailed'));
      return false;
    }
  };

  /* Reopening takes back the points paid for the fix, so it is asked first. */
  const confirmReopen = () =>
    confirm({
      title: t('issue.detail.toasts.reopenTitle'),
      message: t('issue.detail.toasts.reopenMessage'),
      confirmLabel: t('issue.detail.toasts.reopenConfirm'),
      destructive: true,
    });

  const reopen = async () => {
    if (!(await confirmReopen())) return;
    setIsReopening(true);
    try {
      await issuesApi.reopen(issueId);
      await refetchAll();
      notify.success(t('issue.detail.toasts.reopened'));
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.reopenFailed'));
    }
    setIsReopening(false);
  };

  const dispute = async (reason: string): Promise<boolean> => {
    try {
      await issueFeedbackApi.createDispute(issueId, { reason });
      notify.success(t('issue.detail.toasts.disputeFiled'), 5000);
      await refetchAll();
      return true;
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.disputeFailed'));
      return false;
    }
  };

  const submitSurvey = async (answers: SurveyCreateRequest): Promise<boolean> => {
    try {
      const survey = await issueFeedbackApi.submitSurvey(issueId, answers);
      queryClient.setQueryData(surveyKey, survey);
      notify.success(t('issue.detail.toasts.surveyThanks'));
      return true;
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.surveyFailed'));
      return false;
    }
  };

  const fileComplaint = async (complaint: WorkerComplaintCreateRequest): Promise<boolean> => {
    try {
      await workerComplaintsApi.file(complaint);
      notify.success(t('issue.detail.toasts.complaintFiled'));
      return true;
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.complaintFailed'));
      return false;
    }
  };

  /** A one-star rating also reopens the issue for review. */
  const rate = async (rating: number) => {
    if (isRating) return;
    if (rating === REOPENING_RATING && !(await confirmReopen())) return;
    setIsRating(true);
    try {
      const updated = await issuesApi.update(issueId, { citizen_rating: rating });
      queryClient.setQueryData<IssueResponse>(issueKeys.detail(issueId), (current) =>
        current ? { ...current, citizen_rating: updated.citizen_rating ?? rating } : current,
      );
      if (rating === REOPENING_RATING) {
        await issuesApi.reopen(issueId);
        await refetchAll();
        notify.info(t('issue.detail.toasts.oneStarReopened'), 5000);
      } else {
        haptics.success();
      }
    } catch (error) {
      notifyError(error, t('issue.detail.toasts.ratingFailed'));
    }
    setIsRating(false);
  };

  return {
    issue,
    timeline: timelineQuery.data ?? [],
    threads: commentsQuery.data ?? [],
    isCommentsLoading: commentsQuery.isPending,
    commentsLoadError,
    survey,
    isUpvoted: issue?.user_upvoted ?? false,
    isBookmarked: issue?.user_bookmarked ?? false,
    isLoading: issueQuery.isPending,
    loadError: issueQuery.error ? toApiError(issueQuery.error) : null,
    isRefreshing,
    isReopening,
    isRating,
    refresh,
    retry,
    toggleUpvote,
    toggleBookmark,
    postComment,
    deleteComment,
    flag,
    reopen,
    dispute,
    submitSurvey,
    fileComplaint,
    rate,
  };
}

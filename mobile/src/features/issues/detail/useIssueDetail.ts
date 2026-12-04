/**
 * Everything the issue screen shows and does: the issue, its timeline,
 * comments, bookmark and survey, and each action a reader can take.
 *
 * It loads when the screen gains focus (which includes opening it), so
 * changes made elsewhere show on return. It used to load on mount as well,
 * which fetched everything twice every time the screen opened.
 *
 * Actions that a sheet submits resolve to whether they succeeded, so the sheet
 * stays open with what was typed when they fail.
 */

import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { toApiError, type ApiError } from '@civic/api-client';
import type {
  ComplaintCreate,
  IssueCommentResponse,
  IssueResponse,
  IssueTimelineEvent,
  SurveyCreate,
  SurveyResponse,
} from '@civic/api-types';

import { issuesApi as legacyIssuesApi } from '../../../api/issues';
import { workersApi } from '../../../api/workers';
import { haptics } from '../../../lib/haptics';
import { confirm, notify, notifyError } from '../../../lib/notify';
import { logger } from '../../../utils/logger';
import { issuesApi } from '../issues.api';

export type CommentThread = IssueCommentResponse & { replies?: IssueCommentResponse[] };
export type CommentsLoadError = 'forbidden' | 'failed';

const FINISHED_STATUSES = ['resolved', 'closed'];
const REOPENING_RATING = 1;
const BOOKMARK_PAGE = { page: 1, size: 100 };

function listItems<T>(payload: { items?: T[] } | T[]): T[] {
  return Array.isArray(payload) ? payload : payload.items ?? [];
}

export function useIssueDetail(issueId: string) {
  const [issue, setIssue] = useState<IssueResponse | null>(null);
  const [timeline, setTimeline] = useState<IssueTimelineEvent[]>([]);
  const [threads, setThreads] = useState<CommentThread[]>([]);
  const [commentsLoadError, setCommentsLoadError] = useState<CommentsLoadError | null>(null);
  const [survey, setSurvey] = useState<SurveyResponse | null>(null);
  const [isUpvoted, setIsUpvoted] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isBookmarkBusy, setIsBookmarkBusy] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isReopening, setIsReopening] = useState(false);
  const [isRating, setIsRating] = useState(false);

  // A response for an issue the screen has since moved away from is dropped.
  const latestIssueId = useRef(issueId);
  latestIssueId.current = issueId;

  const loadComments = useCallback(async () => {
    try {
      const response = await legacyIssuesApi.getComments(issueId);
      setThreads(listItems<CommentThread>(response.data));
      setCommentsLoadError(null);
    } catch (error) {
      // A 403 used to render as "No comments yet. Be the first!", inviting a
      // reply the server would refuse.
      const apiError = toApiError(error);
      logger.warn('IssueDetail', 'Comments failed to load', apiError);
      setThreads([]);
      setCommentsLoadError(apiError.isForbidden ? 'forbidden' : 'failed');
    }
  }, [issueId]);

  const loadBookmark = useCallback(async () => {
    try {
      const response = await legacyIssuesApi.getBookmarks(BOOKMARK_PAGE);
      const bookmarks = listItems<{ issue_id: string }>(response.data);
      setIsBookmarked(bookmarks.some((bookmark) => bookmark.issue_id === issueId));
    } catch {
      setIsBookmarked(false);
    }
  }, [issueId]);

  const loadSurvey = useCallback(
    async (loaded: IssueResponse) => {
      if (!FINISHED_STATUSES.includes(loaded.status)) {
        setSurvey(null);
        return;
      }
      try {
        const response = await legacyIssuesApi.getSurvey(issueId);
        setSurvey(response.data ?? null);
      } catch {
        setSurvey(null);
      }
    },
    [issueId],
  );

  const load = useCallback(async () => {
    const requestedIssueId = issueId;
    try {
      const [loaded, events] = await Promise.all([issuesApi.get(issueId), issuesApi.getTimeline(issueId)]);
      if (latestIssueId.current !== requestedIssueId) return;
      setIssue(loaded);
      setTimeline(events);
      setIsUpvoted(loaded.user_upvoted ?? false);
      setLoadError(null);
      await Promise.all([loadComments(), loadBookmark(), loadSurvey(loaded)]);
    } catch (error) {
      // Was `catch {}`, so a dropped connection showed "Issue not found".
      if (latestIssueId.current !== requestedIssueId) return;
      setLoadError(toApiError(error));
    } finally {
      if (latestIssueId.current === requestedIssueId) setIsLoading(false);
    }
  }, [issueId, loadComments, loadBookmark, loadSurvey]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  };

  const retry = async () => {
    setIsLoading(true);
    setLoadError(null);
    await load();
  };

  const toggleUpvote = async () => {
    try {
      if (isUpvoted) await legacyIssuesApi.removeUpvote(issueId);
      else await legacyIssuesApi.upvote(issueId);
      const change = isUpvoted ? -1 : 1;
      setIssue((current) =>
        current ? { ...current, upvote_count: Math.max(0, (current.upvote_count || 0) + change) } : current,
      );
      setIsUpvoted(!isUpvoted);
    } catch (error) {
      notifyError(error, isUpvoted ? 'Could not remove your upvote.' : 'Could not add your upvote.');
    }
  };

  const toggleBookmark = async () => {
    setIsBookmarkBusy(true);
    try {
      if (isBookmarked) await legacyIssuesApi.removeBookmark(issueId);
      else await legacyIssuesApi.bookmark(issueId);
      setIsBookmarked(!isBookmarked);
    } catch (error) {
      notifyError(error, isBookmarked ? 'Could not remove the bookmark.' : 'Could not bookmark this.');
    }
    setIsBookmarkBusy(false);
  };

  const postComment = async (text: string, parentId: string | null): Promise<boolean> => {
    try {
      const response = await legacyIssuesApi.addComment(issueId, text, parentId);
      const posted: IssueCommentResponse = response.data;
      setThreads((current) =>
        parentId
          ? current.map((thread) =>
              thread.id === parentId ? { ...thread, replies: [...(thread.replies || []), posted] } : thread,
            )
          : [...current, { ...posted, replies: [] }],
      );
      haptics.success();
      return true;
    } catch (error) {
      notifyError(error, 'Your comment was not posted. Tap send to try again.');
      return false;
    }
  };

  /* Still a blocking dialog: it destroys something the user wrote, and there is no undo. */
  const deleteComment = async (commentId: string) => {
    const isConfirmed = await confirm({
      title: 'Delete this comment?',
      message: 'It is removed for everyone, and cannot be restored.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!isConfirmed) return;
    try {
      await legacyIssuesApi.deleteComment(issueId, commentId);
      setThreads((current) =>
        current
          .filter((thread) => thread.id !== commentId)
          .map((thread) => ({ ...thread, replies: (thread.replies || []).filter((reply) => reply.id !== commentId) })),
      );
      notify.success('Comment deleted.');
    } catch (error) {
      notifyError(error, 'Could not delete that comment.');
    }
  };

  const flag = async (reason: string, details: string): Promise<boolean> => {
    try {
      await legacyIssuesApi.flag(issueId, reason, details);
      notify.success('Reported. Our team will review it.');
      return true;
    } catch (error) {
      notifyError(error, 'Could not submit that report.');
      return false;
    }
  };

  const reopen = async () => {
    setIsReopening(true);
    try {
      await issuesApi.reopen(issueId);
      await load();
      notify.success('Reopened. It is back in the queue.');
    } catch (error) {
      notifyError(error, 'Could not reopen this issue.');
    }
    setIsReopening(false);
  };

  const dispute = async (reason: string): Promise<boolean> => {
    try {
      await legacyIssuesApi.createDispute(issueId, reason);
      notify.success('Dispute filed. The issue is reopened for review.', 5000);
      await load();
      return true;
    } catch (error) {
      notifyError(error, 'Could not file that dispute.');
      return false;
    }
  };

  const submitSurvey = async (answers: SurveyCreate): Promise<boolean> => {
    try {
      const response = await legacyIssuesApi.submitSurvey(issueId, answers);
      setSurvey(response.data);
      notify.success('Thanks — your feedback helps.');
      return true;
    } catch (error) {
      notifyError(error, 'Could not submit your feedback.');
      return false;
    }
  };

  const fileComplaint = async (complaint: ComplaintCreate): Promise<boolean> => {
    try {
      await workersApi.fileComplaint(complaint);
      notify.success('Complaint filed for admin review.');
      return true;
    } catch (error) {
      notifyError(error, 'Could not file that complaint.');
      return false;
    }
  };

  /** A one-star rating also reopens the issue for review. */
  const rate = async (rating: number) => {
    if (isRating) return;
    setIsRating(true);
    try {
      const updated = await issuesApi.update(issueId, { citizen_rating: rating });
      setIssue((current) => (current ? { ...current, citizen_rating: updated.citizen_rating ?? rating } : current));
      if (rating === REOPENING_RATING) {
        await issuesApi.reopen(issueId);
        await load();
        notify.info('Thanks — a one-star rating reopens the issue for review.', 5000);
      } else {
        haptics.success();
      }
    } catch (error) {
      notifyError(error, 'Could not save your rating.');
    }
    setIsRating(false);
  };

  return {
    issue,
    timeline,
    threads,
    commentsLoadError,
    survey,
    isUpvoted,
    isBookmarked,
    isBookmarkBusy,
    isLoading,
    loadError,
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

/**
 * TanStack Query hooks for a reader's feedback on an issue.
 *
 * Upvote and bookmark change the cached issue at once and put it back if the server
 * refuses; the server's answer then settles the count. Comments are their own query, and
 * posting or deleting one refreshes it, so the thread always matches the server.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FlagCreateRequest, IssueCommentCreate, IssueResponse } from '@civic/api-types';

import { issueKeys } from '../issues.queries';
import { issueFeedbackApi } from './issueFeedback.api';

export const issueFeedbackKeys = {
  comments: (issueId: string) => ['issues', 'comments', issueId] as const,
};

export function useIssueComments(issueId: string) {
  return useQuery({
    queryKey: issueFeedbackKeys.comments(issueId),
    queryFn: () => issueFeedbackApi.listComments(issueId),
    enabled: Boolean(issueId),
  });
}

type IssuePatch = (issue: IssueResponse) => IssueResponse;

/** A mutation that patches the cached issue first and restores it when the request fails. */
function useOptimisticIssueToggle<TResult>(
  issueId: string,
  send: (isOn: boolean) => Promise<TResult>,
  optimistic: (isOn: boolean) => IssuePatch,
  settled: (result: TResult) => IssuePatch,
) {
  const queryClient = useQueryClient();
  const key = issueKeys.detail(issueId);
  return useMutation({
    mutationFn: send,
    onMutate: async (isOn: boolean) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<IssueResponse>(key);
      if (previous) queryClient.setQueryData<IssueResponse>(key, optimistic(isOn)(previous));
      return { previous };
    },
    onError: (_error, _isOn, context) => {
      if (context?.previous) queryClient.setQueryData<IssueResponse>(key, context.previous);
    },
    onSuccess: (result) => {
      queryClient.setQueryData<IssueResponse>(key, (current) => (current ? settled(result)(current) : current));
    },
  });
}

/** `mutate(true)` upvotes, `mutate(false)` takes the upvote back. */
export function useUpvoteToggle(issueId: string) {
  return useOptimisticIssueToggle(
    issueId,
    (isOn) => (isOn ? issueFeedbackApi.upvote(issueId) : issueFeedbackApi.removeUpvote(issueId)),
    (isOn) => (issue) => ({
      ...issue,
      user_upvoted: isOn,
      upvote_count: Math.max(0, (issue.upvote_count ?? 0) + (isOn ? 1 : -1)),
    }),
    (state) => (issue) => ({ ...issue, user_upvoted: state.user_upvoted, upvote_count: state.upvote_count }),
  );
}

/** `mutate(true)` bookmarks, `mutate(false)` removes the bookmark. */
export function useBookmarkToggle(issueId: string) {
  return useOptimisticIssueToggle(
    issueId,
    (isOn) => (isOn ? issueFeedbackApi.bookmark(issueId) : issueFeedbackApi.removeBookmark(issueId)),
    (isOn) => (issue) => ({ ...issue, user_bookmarked: isOn }),
    (state) => (issue) => ({ ...issue, user_bookmarked: state.user_bookmarked }),
  );
}

export function usePostComment(issueId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (comment: IssueCommentCreate) => issueFeedbackApi.addComment(issueId, comment),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: issueFeedbackKeys.comments(issueId) }),
  });
}

export function useDeleteComment(issueId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => issueFeedbackApi.deleteComment(issueId, commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: issueFeedbackKeys.comments(issueId) }),
  });
}

export function useFlag(issueId: string) {
  return useMutation({ mutationFn: (flag: FlagCreateRequest) => issueFeedbackApi.flag(issueId, flag) });
}

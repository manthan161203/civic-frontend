/**
 * `/api/v1/issues/{id}` comments, upvotes, bookmarks and flags. Every function resolves to
 * the payload (the client unwraps the envelope) and rejects with an `ApiError`.
 *
 * Upvote and bookmark are PUT to set and DELETE to clear, and answer with the state
 * afterwards, so a repeated tap or a retry is harmless.
 */

import type {
  BookmarkStateResponse,
  FlagCreateRequest,
  FlagResponse,
  IssueCommentCreate,
  IssueCommentResponse,
  UpvoteStateResponse,
} from '@civic/api-types';

import { del, get, post, put } from '../../../api/client';

const issuePath = (issueId: string) => `/api/v1/issues/${issueId}`;

export const issueFeedbackApi = {
  /** Top-level comments with their replies nested, oldest first; internal notes only for staff. */
  listComments: (issueId: string) => get<IssueCommentResponse[]>(`${issuePath(issueId)}/comments`),

  /** `is_internal` is honoured for workers and admins only; a citizen's comment is always public. */
  addComment: (issueId: string, comment: IssueCommentCreate) =>
    post<IssueCommentResponse>(`${issuePath(issueId)}/comments`, comment),

  deleteComment: (issueId: string, commentId: string) =>
    del<void>(`${issuePath(issueId)}/comments/${commentId}`),

  upvote: (issueId: string) => put<UpvoteStateResponse>(`${issuePath(issueId)}/upvote`),
  removeUpvote: (issueId: string) => del<UpvoteStateResponse>(`${issuePath(issueId)}/upvote`),

  bookmark: (issueId: string) => put<BookmarkStateResponse>(`${issuePath(issueId)}/bookmark`),
  removeBookmark: (issueId: string) => del<BookmarkStateResponse>(`${issuePath(issueId)}/bookmark`),

  /** Report the issue, or one of its comments (`comment_id`); a second report is a 409. */
  flag: (issueId: string, flag: FlagCreateRequest) => post<FlagResponse>(`${issuePath(issueId)}/flags`, flag),
};

/** Every comment in the tree, replies after their parent. */
export function flattenComments(comments: readonly IssueCommentResponse[]): IssueCommentResponse[] {
  return comments.flatMap((comment) => [comment, ...flattenComments(comment.replies ?? [])]);
}

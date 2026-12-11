/**
 * `/api/v1/admin/issues`: the issues in the admin's area and what an admin does to them
 * (assign, escalate, unblock, bulk actions, squads, export). Resolves to the payload and
 * rejects with an `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AutoAssignOpenResponse,
  BlockResponseRequest,
  BulkIssueActionRequest,
  BulkIssueActionResponse,
  BulkUnblockResponse,
  IssueAdminResponse,
  PageResponse_IssueAdminResponse_,
  SquadCreateRequest,
  SquadResponse,
  WorkerSuggestionsResponse,
} from '@civic/api-types';

import { del, get, http, post } from '@/api/http';

export interface AdminIssueListParams {
  page?: number;
  size?: number;
  status?: string;
  issue_type?: string;
  ward?: string;
  severity?: string;
  priority?: string;
  department?: string;
  is_escalated?: boolean;
  is_blocked?: boolean;
  ai_flag?: 'low_confidence' | 'poor_resolution';
  search?: string;
}

/** The list's filters (without paging), plus how many days back the export reaches. */
export interface IssueExportParams extends Omit<AdminIssueListParams, 'page' | 'size'> {
  days?: number;
}

export const adminIssuesApi = {
  list: (params: AdminIssueListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_IssueAdminResponse_>('/api/v1/admin/issues', { params, ...options }),

  /** One live issue in the admin's area, in the list's shape; 404 when missing or outside it. */
  get: (issueId: string, options: RequestOptions = {}) =>
    get<IssueAdminResponse>(`/api/v1/admin/issues/${issueId}`, options),

  /** Blocked issues, blocked longest first. */
  listBlocked: (params: { page?: number; size?: number } = {}, options: RequestOptions = {}) =>
    get<PageResponse_IssueAdminResponse_>('/api/v1/admin/issues/blocked', { params, ...options }),

  /** Workers who could take the issue, best first (closest, with the fewest open tasks). */
  listWorkerSuggestions: (issueId: string, options: RequestOptions = {}) =>
    get<WorkerSuggestionsResponse>(`/api/v1/admin/issues/${issueId}/worker-suggestions`, options),

  /** Assigns, or reassigns when someone already has it. */
  assign: (issueId: string, workerId: string) =>
    post<IssueAdminResponse>(`/api/v1/admin/issues/${issueId}/assign`, { worker_id: workerId }),

  escalate: (issueId: string) => post<IssueAdminResponse>(`/api/v1/admin/issues/${issueId}/escalate`),

  remove: (issueId: string) => del<null>(`/api/v1/admin/issues/${issueId}`),

  actOnMany: (request: BulkIssueActionRequest) => post<BulkIssueActionResponse>('/api/v1/admin/issues/bulk', request),

  /** Tries up to `limit` open issues; the rest stay open. */
  autoAssignOpen: (limit = 50) =>
    post<AutoAssignOpenResponse>('/api/v1/admin/issues/auto-assign-open', undefined, { params: { limit } }),

  unblock: (issueId: string, adminNotes: string) =>
    post<IssueAdminResponse>(`/api/v1/admin/issues/${issueId}/unblock`, { admin_notes: adminNotes }),

  /** A reply to the worker that leaves the task blocked. */
  respondToBlock: (issueId: string, response: BlockResponseRequest) =>
    post<IssueAdminResponse>(`/api/v1/admin/issues/${issueId}/block-responses`, response),

  unblockMany: (issueIds: string[], adminNotes: string) =>
    post<BulkUnblockResponse>('/api/v1/admin/issues/bulk-unblock', { issue_ids: issueIds, admin_notes: adminNotes }),

  createSquad: (issueId: string, request: SquadCreateRequest) =>
    post<SquadResponse>(`/api/v1/admin/issues/${issueId}/squad`, request),

  getSquad: (issueId: string) => get<SquadResponse>(`/api/v1/admin/issues/${issueId}/squad`),

  /**
   * The CSV itself, as a Blob, for the same filters as the list; formula-looking cells are
   * already neutralised by the server.
   */
  exportCsv: (params: IssueExportParams = {}) =>
    http.get<Blob>('/api/v1/admin/issues/export', { params, responseType: 'blob' }).then((response) => response.data),
};

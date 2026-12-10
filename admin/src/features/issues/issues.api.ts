/**
 * `/api/v1/issues` for the admin console. Every function resolves to the
 * payload itself and rejects with an `ApiError`.
 *
 * Managing issues (assign, escalate, bulk actions, export) is on
 * `/admin/issues` in `src/api/index.js` until the admin issues item moves it.
 */

import type { IssueCommentResponse, IssueTimelineEvent, SlaDashboardResponse } from '@civic/api-types';

import { get } from '@/api/http';

export const issuesApi = {
  /** Escalated and at-risk open issues and SLA compliance, within the admin's jurisdiction. */
  getSlaDashboard: (config: { signal?: AbortSignal } = {}) =>
    get<SlaDashboardResponse>('/api/v1/issues/sla/dashboard', config),

  /** What happened to one issue, oldest first. */
  getTimeline: (issueId: string, config: { signal?: AbortSignal } = {}) =>
    get<IssueTimelineEvent[]>(`/api/v1/issues/${issueId}/timeline`, config),

  /** The issue's comments with replies nested; staff see internal notes too. */
  listComments: (issueId: string, config: { signal?: AbortSignal } = {}) =>
    get<IssueCommentResponse[]>(`/api/v1/issues/${issueId}/comments`, config),
};

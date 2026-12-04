/**
 * `/api/v1/issues` for the admin console. Every function resolves to the
 * payload itself and rejects with an `ApiError`.
 *
 * Managing issues (assign, escalate, bulk actions, export) is on
 * `/admin/issues` in `src/api/index.js` until the admin issues item moves it.
 */

import type { SlaDashboardResponse } from '@civic/api-types';

import { get } from '@/api/http';

export const issuesApi = {
  /** Escalated and at-risk open issues and SLA compliance, within the admin's jurisdiction. */
  getSlaDashboard: (config: { signal?: AbortSignal } = {}) =>
    get<SlaDashboardResponse>('/api/v1/issues/sla/dashboard', config),
};

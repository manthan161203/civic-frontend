/**
 * `/api/v1/admin` map data: the heatmap, the time machine and the active SOS reports, all
 * limited to the admin's jurisdiction. Resolves to the payload and rejects with an `ApiError`.
 */

import type { HeatmapResponse, SosIssueResponse, TimeMachineResponse } from '@civic/api-types';

import { get } from '@/api/http';

export interface TimeMachineParams {
  start_date: string;
  end_date: string;
  interval_days?: number;
  issue_type?: string;
}

export const mapApi = {
  /** Unfinished issues as points; `is_truncated` when there were more than the limit. */
  getHeatmap: (issueType?: string) =>
    get<HeatmapResponse>('/api/v1/admin/heatmap', { params: issueType ? { issue_type: issueType } : {} }),

  getTimeMachine: (params: TimeMachineParams) =>
    get<TimeMachineResponse>('/api/v1/admin/heatmap/time-machine', { params }),

  listActiveSos: () => get<SosIssueResponse[]>('/api/v1/admin/sos'),
};

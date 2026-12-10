/**
 * `/api/v1/admin/surveys`: satisfaction totals and the answers inside the admin's
 * jurisdiction, paged and filtered on the server, never naming the citizen.
 */

import type { RequestOptions } from '@civic/api-client';
import type { PageResponse_SurveyResponse_, SurveyStatsResponse } from '@civic/api-types';

import { get } from '@/api/http';

export interface SurveyListParams {
  days: number;
  page: number;
  size: number;
  speed_rating?: number;
  fully_resolved?: boolean;
  /** Feedback text, or the start of an issue id. */
  q?: string;
}

export const surveysApi = {
  getStats: (days: number, config: RequestOptions = {}) =>
    get<SurveyStatsResponse>('/api/v1/admin/surveys/stats', { ...config, params: { days } }),

  list: (params: SurveyListParams, config: RequestOptions = {}) =>
    get<PageResponse_SurveyResponse_>('/api/v1/admin/surveys', { ...config, params }),
};

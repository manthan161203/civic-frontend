/**
 * `/api/v1/admin` dashboard, analytics, insights and the admin's own scope. Resolves to the
 * payload (the client unwraps the envelope) and rejects with an `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AdminAnalyticsResponse,
  AdminDashboardResponse,
  AdminInsightsResponse,
  AdminScopeResponse,
} from '@civic/api-types';

import { get } from '@/api/http';

export const insightsApi = {
  getDashboard: () => get<AdminDashboardResponse>('/api/v1/admin/dashboard'),

  /** Counts for the last `days` (7 to 90). `top_wards` items are `{ key, count }`. */
  getAnalytics: (days: number) => get<AdminAnalyticsResponse>('/api/v1/admin/analytics', { params: { days } }),

  /** AI quality figures for the period, with a written summary when AI is available. */
  getInsights: (days: number, narrative = true, options: RequestOptions = {}) =>
    get<AdminInsightsResponse>('/api/v1/admin/insights', { params: { days, narrative }, ...options }),

  /** The district, taluka or ward the signed-in admin manages. */
  getScope: () => get<AdminScopeResponse>('/api/v1/admin/me/scope'),
};

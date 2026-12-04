/**
 * Disputes, surveys, custom issue types and the caller's own complaints and surveys: the
 * legacy paths, until their roadmap item moves them. Reporting, reading and changing
 * issues is in `src/features/issues/issues.api.ts`; comments, upvotes, bookmarks and flags
 * are in `src/features/issues/feedback/issueFeedback.api.ts`, both on `/api/v1`.
 *
 * @typedef {import('@civic/api-types').SurveyCreate} SurveyCreate
 * @typedef {import('@civic/api-types').SurveyResponse} SurveyResponse
 * @typedef {import('@civic/api-types').DisputeResponse} DisputeResponse
 * @typedef {import('@civic/api-types').CustomIssueTypeResponse} CustomIssueTypeResponse
 */
import api from './client';

export const issuesApi = {
  // Disputes
  createDispute: (id, reason) => api.post(`/issues/${id}/dispute`, { reason }),
  // Satisfaction Survey
  submitSurvey: (id, data) => api.post(`/issues/${id}/survey`, data),
  getSurvey: (id) => api.get(`/issues/${id}/survey`),
  // Custom Issue Types
  getApprovedCustomTypes: () => api.get('/issues/custom-types'),
  // My complaints & surveys
  getMyComplaints: (params) => api.get('/me/complaints', { params }),
  getMySurveys: (params) => api.get('/me/surveys', { params }),
};

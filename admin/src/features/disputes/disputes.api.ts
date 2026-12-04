/**
 * `/api/v1/admin/disputes`: disputes on issues inside the admin's jurisdiction. Resolves to
 * the payload (the client unwraps the envelope) and rejects with an `ApiError`.
 */

import type {
  DisputeResponse,
  DisputeReviewRequest,
  DisputeStatus,
  PageResponse_DisputeResponse_,
} from '@civic/api-types';

import { get, patch } from '@/api/http';

export interface DisputeListParams {
  status?: DisputeStatus;
  page?: number;
  size?: number;
}

export const disputesApi = {
  list: (params: DisputeListParams = {}) =>
    get<PageResponse_DisputeResponse_>('/api/v1/admin/disputes', { params }),

  /** Move to `under_review`, or decide: accepting frees the issue for a new worker; rejecting restores the resolution. */
  review: (disputeId: string, review: DisputeReviewRequest) =>
    patch<DisputeResponse>(`/api/v1/admin/disputes/${disputeId}`, review),
};

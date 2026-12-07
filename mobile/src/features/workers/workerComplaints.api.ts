/**
 * `/api/v1/worker-complaints`: a citizen's complaint about the worker on one of their issues,
 * and the complaints they filed. Every function resolves to the payload and rejects with an
 * `ApiError`.
 */

import type {
  PageResponse_WorkerComplaintResponse_,
  WorkerComplaintCreateRequest,
  WorkerComplaintResponse,
} from '@civic/api-types';

import { get, post } from '../../api/client';

export const workerComplaintsApi = {
  /** The worker is the one on the issue, which must be the caller's. */
  file: (complaint: WorkerComplaintCreateRequest) =>
    post<WorkerComplaintResponse>('/api/v1/worker-complaints', complaint),

  listMine: (params: { page?: number; size?: number } = {}) =>
    get<PageResponse_WorkerComplaintResponse_>('/api/v1/worker-complaints', { params }),
};

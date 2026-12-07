/**
 * `/api/v1/workers/me`: the signed-in worker's tasks, day, availability, location and shifts.
 * Every function resolves to the payload and rejects with an `ApiError`.
 */

import type {
  IssueResponse,
  PageResponse_IssueResponse_,
  WorkerAvailabilityResponse,
  WorkerLocationResponse,
  WorkerShiftResponse,
  WorkerTaskStatsResponse,
} from '@civic/api-types';

import { del, get, post, put } from '../../api/client';

export interface TaskHistoryParams {
  page?: number;
  size?: number;
  status?: string;
}

export const workersApi = {
  /** Open tasks assigned to the worker. */
  listTasks: () => get<IssueResponse[]>('/api/v1/workers/me/tasks'),

  listTaskHistory: (params: TaskHistoryParams = {}) =>
    get<PageResponse_IssueResponse_>('/api/v1/workers/me/tasks/history', { params }),

  /** Today's counts, from local midnight. */
  getStats: () => get<WorkerTaskStatsResponse>('/api/v1/workers/me/stats'),

  acceptTask: (issueId: string) => post<IssueResponse>(`/api/v1/workers/me/tasks/${issueId}/accept`),

  rejectTask: (issueId: string, reason?: string) =>
    post<IssueResponse>(`/api/v1/workers/me/tasks/${issueId}/reject`, { reason: reason || null }),

  /** Leaves the task with the worker, flagged for an admin; `reason` is at least 3 characters. */
  blockTask: (issueId: string, reason: string) =>
    post<IssueResponse>(`/api/v1/workers/me/tasks/${issueId}/block`, { reason }),

  /** `form` carries `after_photo` and optionally `resolution_notes`. */
  resolveTask: (issueId: string, form: FormData) =>
    post<IssueResponse>(`/api/v1/workers/me/tasks/${issueId}/resolve`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** Online: the app is open and connected. */
  setOnline: (isOnline: boolean) =>
    put<WorkerAvailabilityResponse>('/api/v1/workers/me/availability', { is_online: isOnline }),

  /** Available: taking new tasks; false for a break while staying online. */
  setAvailable: (isAvailable: boolean) =>
    put<WorkerAvailabilityResponse>('/api/v1/workers/me/availability', { is_available: isAvailable }),

  updateLocation: (latitude: number, longitude: number) =>
    put<WorkerLocationResponse>('/api/v1/workers/me/location', { latitude, longitude }),

  listShifts: () => get<WorkerShiftResponse[]>('/api/v1/workers/me/shifts'),

  /** One shift per day (0 = Monday); setting a day again replaces it. Times are HH:MM. */
  setShift: (dayOfWeek: number, startTime: string, endTime: string) =>
    put<WorkerShiftResponse>(`/api/v1/workers/me/shifts/${dayOfWeek}`, { start_time: startTime, end_time: endTime }),

  deleteShift: (dayOfWeek: number) => del<null>(`/api/v1/workers/me/shifts/${dayOfWeek}`),
};

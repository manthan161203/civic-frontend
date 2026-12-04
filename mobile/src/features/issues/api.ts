/**
 * `/api/v1/issues` for the mobile app: reporting, reading and changing issues.
 * Every function resolves to the payload itself (the client unwraps the
 * envelope) and rejects with an `ApiError`.
 *
 * Comments, upvotes, flags, bookmarks, disputes and surveys still live in
 * `src/api/issues.js` until their own roadmap items move them.
 */

import type {
  IssueCreate,
  IssuePriority,
  IssueResponse,
  IssueStatus,
  IssueTimelineEvent,
  IssueUpdate,
  PageResponse_IssueResponse_,
  WardHealthResponse,
} from '@civic/api-types';

import { del, get, patch, post } from '../../api/client';

export type IssuePage = PageResponse_IssueResponse_;
export type PhotoKind = 'before' | 'after';
export type IssueSort = 'newest' | 'oldest' | 'most_upvoted';

export interface IssueListParams {
  page?: number;
  size?: number;
  status?: IssueStatus;
  priority?: IssuePriority;
  issue_type?: string;
  ward?: string;
  sort?: IssueSort;
}

export interface NearbyParams {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  issueType?: string;
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const issuesApi = {
  /** The caller's own reports (citizen), assigned issues (worker) or jurisdiction (admin). */
  list: (params: IssueListParams = {}) => get<IssuePage>('/api/v1/issues', { params }),

  /** Issues the caller upvoted, other than their own. */
  listFollowing: (params: { page?: number; size?: number } = {}) =>
    get<IssuePage>('/api/v1/issues/following', { params }),

  /** Description, address or ward containing `text` (at least 2 characters), most upvoted first. */
  search: (text: string, params: Omit<IssueListParams, 'sort'> = {}) =>
    get<IssuePage>('/api/v1/issues/search', { params: { ...params, q: text } }),

  /** Issues that are not closed within `radiusKm` of a point: the public map. */
  listNearby: ({ latitude, longitude, radiusKm, issueType }: NearbyParams) =>
    get<IssueResponse[]>('/api/v1/issues/nearby', {
      params: { latitude, longitude, radius_km: radiusKm, issue_type: issueType },
    }),

  getWardHealth: (ward: string) =>
    get<WardHealthResponse>('/api/v1/issues/ward-health', { params: { ward } }),

  get: (issueId: string) => get<IssueResponse>(`/api/v1/issues/${issueId}`),

  getTimeline: (issueId: string) =>
    get<IssueTimelineEvent[]>(`/api/v1/issues/${issueId}/timeline`),

  /** Citizens (and the super admin) report; a nearby duplicate is linked instead of assigned. */
  report: (issue: IssueCreate) => post<IssueResponse>('/api/v1/issues', issue),

  /**
   * `before` photos are the reporter's; `after` photos the assigned worker's.
   * `formData` carries one or more files under the `photos` field.
   */
  addPhotos: (issueId: string, formData: FormData, photoType: PhotoKind = 'before') =>
    post<IssueResponse>(`/api/v1/issues/${issueId}/photos`, formData, {
      ...multipart,
      params: { photo_type: photoType },
    }),

  removePhoto: (issueId: string, url: string, photoType: PhotoKind = 'before') =>
    del<IssueResponse>(`/api/v1/issues/${issueId}/photos`, {
      params: { url, photo_type: photoType },
    }),

  /**
   * A citizen may rate and close their own resolved issue; workers change the
   * status of issues assigned to them; admins change issues in their scope.
   */
  update: (issueId: string, changes: IssueUpdate) =>
    patch<IssueResponse>(`/api/v1/issues/${issueId}`, changes),

  /** The reporter, or an admin in scope, reopens a resolved or closed issue. */
  reopen: (issueId: string) => post<IssueResponse>(`/api/v1/issues/${issueId}/reopen`),
};

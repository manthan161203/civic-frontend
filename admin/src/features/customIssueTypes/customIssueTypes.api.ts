/**
 * `/api/v1/admin/custom-issue-types`: labels citizens typed under "other", most used first.
 * Only the state admin may approve, unapprove, rename or delete one, because an approved type
 * is offered to everyone.
 */

import type { CustomIssueTypeResponse } from '@civic/api-types';

import { del, get, patch, post } from '@/api/http';

export const customIssueTypesApi = {
  list: (isApproved?: boolean) =>
    get<CustomIssueTypeResponse[]>('/api/v1/admin/custom-issue-types', {
      params: isApproved === undefined ? {} : { is_approved: isApproved },
    }),

  approve: (typeId: string) =>
    post<CustomIssueTypeResponse>(`/api/v1/admin/custom-issue-types/${typeId}/approve`),

  /** Takes the type off the citizens' report screen; reports already filed keep it. */
  unapprove: (typeId: string) =>
    post<CustomIssueTypeResponse>(`/api/v1/admin/custom-issue-types/${typeId}/unapprove`),

  /** 409 when another type already has the label, 422 when it has no letters. */
  rename: (typeId: string, label: string) =>
    patch<CustomIssueTypeResponse>(`/api/v1/admin/custom-issue-types/${typeId}`, { label }),

  delete: (typeId: string) => del<null>(`/api/v1/admin/custom-issue-types/${typeId}`),
};

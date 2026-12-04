/**
 * `/api/v1/admin/custom-issue-types`: labels citizens typed under "other", most used first.
 * Only the state admin may approve one, because an approved type is offered to everyone.
 */

import type { CustomIssueTypeResponse } from '@civic/api-types';

import { get, post } from '@/api/http';

export const customIssueTypesApi = {
  list: (isApproved?: boolean) =>
    get<CustomIssueTypeResponse[]>('/api/v1/admin/custom-issue-types', {
      params: isApproved === undefined ? {} : { is_approved: isApproved },
    }),

  approve: (typeId: string) =>
    post<CustomIssueTypeResponse>(`/api/v1/admin/custom-issue-types/${typeId}/approve`),
};

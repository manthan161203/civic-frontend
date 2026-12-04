/** `/api/v1/chat`: one turn with the civic assistant. Resolves to the reply payload. */

import type { ChatResponse } from '@civic/api-types';

import { post } from '../../api/client';

export const chatApi = {
  /** The assistant's answer; ``issueId`` grounds it in an issue the user may see. */
  send: (message: string, issueId?: string | null) =>
    post<ChatResponse>('/api/v1/chat', { message, issue_id: issueId ?? null }),
};

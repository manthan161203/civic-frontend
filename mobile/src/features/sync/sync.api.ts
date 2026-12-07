/**
 * `/api/v1/sync`: replays the actions queued while offline. The server runs each through the
 * same service as the online call and claims its `client_id`, so a replay is never applied
 * twice. Resolves to the payload and rejects with an `ApiError`.
 */

import type { SyncAction, SyncResponse } from '@civic/api-types';

import { post } from '../../api/client';

export const syncApi = {
  syncOfflineActions: (actions: SyncAction[]) => post<SyncResponse>('/api/v1/sync', { actions }),
};

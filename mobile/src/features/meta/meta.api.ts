/**
 * `/api/v1/meta`: what the server can do right now (its version, whether a phone number can be
 * changed). Resolves to the payload and rejects with an `ApiError`.
 */

import type { ApiMetaResponse } from '@civic/api-types';

import { get } from '../../api/client';

export const metaApi = {
  get: () => get<ApiMetaResponse>('/api/v1/meta'),
};

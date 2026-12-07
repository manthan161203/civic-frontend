/**
 * The admin app's legacy API surface: the calls not yet moved to `/api/v1`. Domains on
 * `/api/v1` live in `src/features/<domain>/<domain>.api.ts` and resolve to the payload.
 *
 * Every method is typed against `@civic/api-types`, which is generated from the
 * backend's own OpenAPI document — so a schema change on the server shows up
 * here as a type error rather than as `undefined` at runtime.
 *
 * Methods resolve to `{ data }` to match what every existing page destructures.
 * New code can import the verb helpers from `./http` directly and get the body
 * without the wrapper:
 *
 *   import { get } from '@/api/http';
 *   const flags = await get('/api/v1/admin/flags');
 *
 * Failures reject with an `ApiError` (see `./errors`), never a raw axios error.
 *
 * ── Request cancellation ─────────────────────────────────────────────────────
 *
 * List methods take a trailing `config` that is spread into the axios call, so
 * TanStack Query's `signal` can be forwarded:
 *
 *   queryFn: ({ signal }) => adminApi.getIssues(params, { signal })
 *
 * Without it, Query cannot abort an in-flight request when a component
 * unmounts or a query key changes — a user typing in the search box leaves a
 * trail of requests whose responses race, and the last one to *arrive* wins
 * regardless of which query it answered.
 *
 * The methods the migrated screens use take it today; the rest gain it as their
 * screen converts, so this stays a reviewable change rather than one 583-line
 * mechanical diff touching every call site at once.
 *
 * @see ./http.js         the shared @civic/api-client with the console's settings
 * @see ./permissions.js  role checks
 */

import { get, post } from './http';

/**
 * @typedef {import('@civic/api-types').UserResponse} UserResponse
 * @typedef {import('@civic/api-types').TokenResponse} TokenResponse
 * @typedef {import('@civic/api-types').SendOTPResponse} SendOTPResponse
 * @typedef {import('@civic/api-types').UpdateProfileRequest} UpdateProfileRequest
 * @typedef {import('@civic/api-types').AnnouncementCreateRequest} AnnouncementCreateRequest
 * @typedef {import('@civic/api-types').GeofenceCreateRequest} GeofenceCreateRequest
 * @typedef {import('@civic/api-types').GeofenceUpdateRequest} GeofenceUpdateRequest
 * @typedef {import('@civic/api-types').GeofenceResponse} GeofenceResponse
 * @typedef {import('@civic/api-types').BulkIssueActionRequest} BulkIssueActionRequest
 * @typedef {import('@civic/api-types').AdminMessageSendRequest} AdminMessageSendRequest
 * @typedef {import('@civic/api-types').OverrideGrantRequest} GrantOverrideRequest
 * @typedef {import('@civic/api-types').ComplaintResolve} ComplaintResolve
 */

/**
 * Keep the `{ data }` envelope every page already destructures.
 * @template T
 * @param {Promise<T>} promise
 * @returns {Promise<{ data: T }>}
 */
const wrap = (promise) => promise.then((data) => ({ data }));

/* ══ Auth ═══════════════════════════════════════════════════════════════════ */


/* ══ Admin ══════════════════════════════════════════════════════════════════ */

export const adminApi = {
  /* ── Admin overrides (super-admin only) ──────────────────────────────── */

  /** @param {GrantOverrideRequest} data */
  grantOverride: (data) => wrap(post('/admin/overrides/grant', data)),

  /** @param {number} [page] @param {number} [size] @param {object} [config] */
  getActiveOverrides: (page = 1, size = 20, config) =>
    wrap(get('/admin/overrides/active', { params: { page, size }, ...config })),

  /** @param {string} override_id */
  revokeOverride: (override_id) => wrap(post(`/admin/overrides/${override_id}/revoke`)),

  /** @param {number} [page] @param {number} [size] @param {object} [config] */
  getOverrideAuditLog: (page = 1, size = 50, config) =>
    wrap(get('/admin/overrides/audit-log', { params: { page, size }, ...config })),

  /* ── Admin messaging ─────────────────────────────────────────────────── */

  /** @param {AdminMessageSendRequest} data */
  sendMessage: (data) => wrap(post('/admin/messages', data)),

  /** @param {boolean} [unread_only] @param {number} [page] @param {number} [size] */
  getInbox: (unread_only = false, page = 1, size = 20) =>
    wrap(get('/admin/messages/inbox', { params: { unread_only, page, size } })),

  /** @param {number} [page] @param {number} [size] */
  getSentMessages: (page = 1, size = 20) =>
    wrap(get('/admin/messages/sent', { params: { page, size } })),

  /** @param {string} message_id */
  getMessage: (message_id) => wrap(get(`/admin/messages/${message_id}`)),

  getUnreadCount: () => wrap(get('/admin/messages/unread/count')),
};

/* ══ Public (no auth) ═══════════════════════════════════════════════════════ */

export const publicApi = {
  /** @param {{ limit?: number, days?: number }} [params] */
  getLeaderboard: (params) => wrap(get('/public/leaderboard', { params })),
};

/* Locations moved to `@/features/locations` (on /api/v1). */

/* ══ Re-exports so pages need only one import ═══════════════════════════════ */

export { ApiError, getErrorMessage, getFieldErrors, toApiError } from '@civic/api-client';
export { can, canCall, canVisit, isAdminUser, isSuperAdmin, hasAtLeastRole, ROLE_LABELS, ALLOWED_ADMIN_ROLES } from './permissions';
export { tokens, onSessionEnded, BASE_URL } from './http';

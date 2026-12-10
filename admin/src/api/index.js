/**
 * Re-exports, so a page can take errors, permissions and the session helpers from one place.
 *
 * Every API call lives in a feature module on `/api/v1` and resolves to the payload:
 * `src/features/<domain>/<domain>.api.ts` (for example `adminIssuesApi`, `adminWorkersApi`).
 * The `adminApi` object that wrapped the legacy paths in `{ data }` is gone; nothing in the
 * console calls a legacy backend path any more.
 *
 * @see ./http.js         the shared @civic/api-client with the console's settings
 * @see ./permissions.js  role checks
 */

export { ApiError, getErrorMessage, getFieldErrors, toApiError } from '@civic/api-client';
export {
  can,
  canCall,
  canVisit,
  isAdminUser,
  isSuperAdmin,
  hasAtLeastRole,
  ROLE_LABELS,
  ALLOWED_ADMIN_ROLES,
} from './permissions';
export { tokens, onSessionEnded, BASE_URL } from './http';

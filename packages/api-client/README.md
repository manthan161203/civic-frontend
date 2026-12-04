# @civic/api-client

The HTTP client both Civic apps build from. Each app calls `createApiClient` once with its own
token storage and base URL; screens use the returned `get` / `post` / `put` / `patch` / `del`.

- Every rejection is an `ApiError` (`kind`, `message`, `fieldErrors`, `requestId`).
- A 401 triggers one shared token refresh and a replay; only a failed refresh ends the session.
- Only repeatable requests retry: GET, HEAD, OPTIONS, PUT, or a write sent with an
  `Idempotency-Key` header. Every `/api/v1` POST, PATCH and DELETE gets a random key
  (`createRandomIdempotencyKey`, or `createIdempotencyKey` in the options), reused by its
  retries, so the server answers a retry with the first response. Legacy-path writes get no key
  and are sent once, because their server code cannot deduplicate them.
- `/api/v1/*` responses are unwrapped from the envelope; legacy paths return the body unchanged.

Tests live in `admin/__tests__/api-client/`.

/**
 * The `/api/v1` response envelope (backend `app/schemas/api_response.py`):
 *
 *   { "success": true,  "data": ..., "message": "", "errors": null, "request_id": "..." }
 *   { "success": false, "data": null, "message": "...", "errors": [...], "request_id": "..." }
 *
 * Lists put `{ items, total, page, size }` in `data`. Every route is under `/api/v1`
 * except the health probes (`/health/*`), which answer with a bare body.
 */

export const API_V1_PREFIX = '/api/v1/';

export interface EnvelopeErrorDetail {
  field: string | null;
  message: string;
  code: string | null;
}

export interface Envelope<T> {
  success: boolean;
  data: T | null;
  message: string;
  errors: EnvelopeErrorDetail[] | null;
  request_id: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export function isEnvelope(body: unknown): body is Envelope<unknown> {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as Record<string, unknown>).success === 'boolean' &&
    'data' in body
  );
}

/** True for a URL on the versioned API, relative (`/api/v1/meta`) or absolute. */
export function isVersionedUrl(url: string | undefined): boolean {
  return Boolean(url?.includes(API_V1_PREFIX));
}

/**
 * The payload a screen wants: `data` from an `/api/v1` response, the whole body from
 * anything else (the health probes). A bare body is never unwrapped, even when it happens
 * to have `success` and `data` keys.
 */
export function unwrapBody<T>(url: string | undefined, body: unknown): T {
  if (isVersionedUrl(url) && isEnvelope(body)) return body.data as T;
  return body as T;
}

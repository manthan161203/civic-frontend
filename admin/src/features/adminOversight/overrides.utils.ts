/**
 * Plain words for the override grant form, and readable names for its tables.
 */

import { ApiError, toApiError } from '@civic/api-client';

/** What each field needs, said the way the form asks for it. */
const PLAIN_FIELD_MESSAGES: Readonly<Record<string, string>> = {
  target_admin_id: 'Pick the admin from the list.',
  target_scope_id: 'Pick the place to open up from the lists.',
  scope_level: 'Choose a district, taluka or ward.',
  reason: 'Write a reason of up to 500 characters.',
  duration_minutes: 'Enter a whole number of minutes, or leave it blank for no end.',
};

/**
 * Pydantic's own wording ("Input should be a valid UUID, invalid character: found `n` at 0"),
 * which is about the request, not about what the admin did.
 */
function isValidatorWording(message: string): boolean {
  return /input should|valid uuid|field required|value is not|unable to parse|type_error|value_error/i.test(message);
}

/** The field's plain message when the server's is validator wording; the server's otherwise. */
export function buildPlainFieldMessage(field: string, message: string): string {
  const name = field.split('.').pop() ?? field;
  if (!isValidatorWording(message)) return message;
  return PLAIN_FIELD_MESSAGES[name] ?? 'Check this value.';
}

/**
 * The same error with every field message in plain words, and the field names without the
 * `body.` prefix, so the grant form can place them on its controls.
 */
export function toPlainOverrideError(error: unknown): ApiError {
  const apiError = toApiError(error);
  if (!apiError.fieldErrors) return apiError;
  const fieldErrors: Record<string, string> = {};
  for (const [field, message] of Object.entries(apiError.fieldErrors)) {
    fieldErrors[field.split('.').pop() ?? field] = buildPlainFieldMessage(field, message);
  }
  return new ApiError({
    kind: apiError.kind,
    message: apiError.message,
    status: apiError.status,
    fieldErrors,
    requestId: apiError.requestId,
    code: apiError.code,
    cause: error,
  });
}

/** "ward:8bfcf7e8-…" from the audit log → its level. */
export function parseScopeLevel(targetScope: string | null | undefined): string | null {
  const [level, scopeId] = String(targetScope ?? '').split(':');
  return scopeId ? level : null;
}

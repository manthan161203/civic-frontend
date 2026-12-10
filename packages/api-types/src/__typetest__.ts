/**
 * Compile-time tests. Not shipped, not run — `tsc --noEmit` either accepts this
 * file or it doesn't, which is the whole assertion.
 *
 * Its job is to fail loudly when a regeneration silently changes a shape both
 * apps depend on. `@ts-expect-error` lines are as load-bearing as the positive
 * assertions: each one proves the types actually reject something, rather than
 * having collapsed to `any` — which is the usual way a generated types package
 * rots without anyone noticing.
 */

import type {
  ApiResponse_IssueResponse_,
  ApiResponse_TokenResponse_,
  ApiResponse_UserResponse_,
  IssueCreate,
  IssueUpdate,
  PageResponse_IssueResponse_,
  PasswordLoginRequest,
  UpdateProfileRequest,
  SyncRequest,
  RequestBody,
  ResponseBody,
  QueryParams,
  ApiPath,
} from "./index";

/** Asserts two types are mutually assignable. */
type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const assert = <T extends true>(_: T) => {};

/* ── Path-driven helpers resolve to the same models as the aliases ───────── */
/* Every route is under /api/v1, and every response is the envelope.         */

assert<Exact<RequestBody<"/api/v1/issues", "post">, IssueCreate>>(true);
assert<Exact<ResponseBody<"/api/v1/issues", "post">, ApiResponse_IssueResponse_>>(true);
assert<Exact<RequestBody<"/api/v1/auth/login", "post">, PasswordLoginRequest>>(true);
assert<Exact<ResponseBody<"/api/v1/auth/login", "post">, ApiResponse_TokenResponse_>>(true);
assert<Exact<ResponseBody<"/api/v1/me", "get">, ApiResponse_UserResponse_>>(true);
assert<Exact<RequestBody<"/api/v1/sync", "post">, SyncRequest>>(true);
assert<Exact<RequestBody<"/api/v1/issues/{issue_id}", "patch">, IssueUpdate>>(true);

/* ── A page is items, total, page and size ───────────────────────────────── */

const page: PageResponse_IssueResponse_ = { items: [], total: 0, page: 1, size: 20 };
void page;

/* ── Query params are typed, and unknown ones are rejected ───────────────── */

const issueQuery: QueryParams<"/api/v1/issues", "get"> = { page: 1, size: 20, sort: "newest" };
void issueQuery;

// @ts-expect-error — `/api/v1/issues` has no `severity` filter; that is `/api/v1/admin/issues`.
const wrongQuery: QueryParams<"/api/v1/issues", "get"> = { severity: "high" };
void wrongQuery;

/* ── The surface split is enforced, not just documented ──────────────────── */

// @ts-expect-error — taluka_id was removed from UpdateProfileRequest entirely.
const escalate: UpdateProfileRequest = { taluka_id: "any-uuid" };
void escalate;

// ward_id survives, but only a citizen may send it (403 otherwise — see
// REQUEST_FIELD_ACCESS.UpdateProfileRequest). Types cannot express that.
const citizenHomeWard: UpdateProfileRequest = { ward_id: "ward-uuid" };
void citizenHomeWard;

/* ── Routes that do not exist stay non-constructible ─────────────────────── */

// @ts-expect-error — no DELETE /api/v1/issues/{id}; deleting is an admin action,
// DELETE /api/v1/admin/issues/{id}.
type NoSuchRoute = ResponseBody<"/api/v1/issues/{issue_id}", "delete">;
void 0 as unknown as NoSuchRoute;

// PATCH /admin/announcements/{id} now exists. This assertion was inverted when
// the endpoint landed — it previously carried a @ts-expect-error recording that
// the admin app's Edit modal called a route the backend had never defined, so
// editing an announcement 405'd.
//
// Kept as a positive assertion rather than deleted: it is the thing that fails
// if the route is ever removed again.
type AnnouncementPatch = RequestBody<"/api/v1/admin/announcements/{announcement_id}", "patch">;
const announcementEdit: AnnouncementPatch = { title: "Corrected title" };
void announcementEdit;

// Re-scoping is deliberately not offered — the citizens who received a ward
// announcement are not the ones who would receive it as a district one, so a
// scope change is a delete plus a new post.
// @ts-expect-error — `scope` is not part of the update body.
const rescope: AnnouncementPatch = { scope: "state" };
void rescope;

/* ── Every path is a literal, so typos cannot reach the network ──────────── */

const known: ApiPath = "/api/v1/workers/me/tasks/{issue_id}/block";
void known;

// @ts-expect-error — not a route.
const typo: ApiPath = "/worker/tasks";
void typo;

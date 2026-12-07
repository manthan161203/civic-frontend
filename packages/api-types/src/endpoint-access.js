/**
 * Endpoint access manifest — GENERATED. Do not hand-edit.
 * Refresh with:
 *   python3 scripts/derive-endpoint-access.py ../../civic-backend
 *
 * `roles`    the roles the backend accepts. `null` means unauthenticated.
 *            Route-level only: several admin routes additionally narrow
 *            results by jurisdiction via `apply_admin_scope`, so a
 *            `ward_admin` who is listed here can still receive 403 or an
 *            empty page for anything outside their ward.
 * `surfaces` which app currently calls it. `[]` means neither — either a
 *            backend-only concern (health, setup) or an unwired feature.
 */

export const ADMIN_ROLES = ["admin", "district_admin", "taluka_admin", "ward_admin"];
export const ALL_ROLES = ["citizen", "worker", "admin", "district_admin", "taluka_admin", "ward_admin"];

export const ENDPOINT_ACCESS = {
  "GET /": {
    "roles": null,
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /admin/admins": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/admins": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PUT /admin/admins/{admin_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/analytics": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/announcements": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/announcements": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "DELETE /admin/announcements/{announcement_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PATCH /admin/announcements/{announcement_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/blocked-tasks": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/blocked-tasks/bulk-unblock": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/citizens": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/citizens/{citizen_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/citizens/{citizen_id}/deactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/citizens/{citizen_id}/reactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/complaints": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "complaints"
  },
  "POST /admin/complaints/{complaint_id}/resolve": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "complaints"
  },
  "GET /admin/custom-issue-types": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /admin/custom-issue-types/{type_id}/approve": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /admin/dashboard": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/disputes": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /admin/disputes/{dispute_id}/resolve": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /admin/flags": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PATCH /admin/flags/{flag_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/geofences": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/geofences": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "DELETE /admin/geofences/{geofence_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PATCH /admin/geofences/{geofence_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/geofences/{geofence_id}/alerts": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/geofences/{geofence_id}/workers": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/heatmap": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/heatmap/timemachine": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/insights": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/issues": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/auto-assign-open": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/bulk": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/issues/export": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "DELETE /admin/issues/{issue_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/{issue_id}/assign": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/{issue_id}/escalate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/{issue_id}/reassign": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/{issue_id}/respond-to-block": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/issues/{issue_id}/unblock": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/me/scope": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/messages": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/messages/inbox": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/messages/sent": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/messages/unread/count": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/messages/{message_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/notifications/geofence": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/overrides/active": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/overrides/audit-log": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/overrides/grant": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/overrides/{override_id}/revoke": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/sos/active": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "POST /admin/squads": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/squads/{issue_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "admin"
  },
  "GET /admin/surveys/stats": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "DELETE /admin/users/{user_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PATCH /admin/users/{user_id}/role": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/workers": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/leaderboard": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/locations": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/{worker_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "PUT /admin/workers/{worker_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/{worker_id}/complaints": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "complaints"
  },
  "POST /admin/workers/{worker_id}/deactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/{worker_id}/location": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/workers/{worker_id}/reactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /admin/workers/{worker_id}/report": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "POST /admin/workers/{worker_id}/resend-invitation": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "admin"
  },
  "GET /announcements": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "GET /api/v1/admin/admins": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/account_routes"
  },
  "POST /api/v1/admin/admins": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "v1/account_routes"
  },
  "PATCH /api/v1/admin/admins/{admin_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "v1/account_routes"
  },
  "GET /api/v1/admin/analytics": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/insight_routes"
  },
  "GET /api/v1/admin/announcements": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/announcement_routes"
  },
  "POST /api/v1/admin/announcements": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/announcement_routes"
  },
  "DELETE /api/v1/admin/announcements/{announcement_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/announcement_routes"
  },
  "PATCH /api/v1/admin/announcements/{announcement_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/announcement_routes"
  },
  "GET /api/v1/admin/citizens": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/citizen_routes"
  },
  "GET /api/v1/admin/citizens/{citizen_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/citizen_routes"
  },
  "POST /api/v1/admin/citizens/{citizen_id}/deactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/citizen_routes"
  },
  "POST /api/v1/admin/citizens/{citizen_id}/reactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/citizen_routes"
  },
  "GET /api/v1/admin/custom-issue-types": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/custom_issue_type_routes"
  },
  "POST /api/v1/admin/custom-issue-types/{type_id}/approve": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/custom_issue_type_routes"
  },
  "GET /api/v1/admin/dashboard": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/insight_routes"
  },
  "GET /api/v1/admin/disputes": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/dispute_routes"
  },
  "PATCH /api/v1/admin/disputes/{dispute_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/dispute_routes"
  },
  "GET /api/v1/admin/flags": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/flag_routes"
  },
  "PATCH /api/v1/admin/flags/{flag_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/flag_routes"
  },
  "POST /api/v1/admin/geofence-alerts": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "GET /api/v1/admin/geofences": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "POST /api/v1/admin/geofences": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "DELETE /api/v1/admin/geofences/{geofence_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "PATCH /api/v1/admin/geofences/{geofence_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "GET /api/v1/admin/geofences/{geofence_id}/alerts": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "GET /api/v1/admin/geofences/{geofence_id}/workers": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/geofence_routes"
  },
  "GET /api/v1/admin/heatmap": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/map_routes"
  },
  "GET /api/v1/admin/heatmap/time-machine": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/map_routes"
  },
  "GET /api/v1/admin/insights": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/insight_routes"
  },
  "GET /api/v1/admin/insights/sla-risks": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/insight_routes"
  },
  "GET /api/v1/admin/insights/ward-digest": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/insight_routes"
  },
  "GET /api/v1/admin/issues": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/auto-assign-open": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/admin/issues/blocked": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/bulk": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/bulk-unblock": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/admin/issues/export": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "DELETE /api/v1/admin/issues/{issue_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/{issue_id}/assign": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/{issue_id}/block-responses": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/{issue_id}/escalate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/admin/issues/{issue_id}/squad": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/{issue_id}/squad": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/admin/issues/{issue_id}/unblock": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/admin/issues/{issue_id}/worker-suggestions": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/admin/me/scope": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/scope_routes"
  },
  "POST /api/v1/admin/messages": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/message_routes"
  },
  "GET /api/v1/admin/messages/inbox": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/message_routes"
  },
  "GET /api/v1/admin/messages/sent": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/message_routes"
  },
  "GET /api/v1/admin/messages/unread-count": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/message_routes"
  },
  "GET /api/v1/admin/messages/{message_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/message_routes"
  },
  "GET /api/v1/admin/overrides": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/override_routes"
  },
  "POST /api/v1/admin/overrides": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "v1/override_routes"
  },
  "GET /api/v1/admin/overrides/audit-log": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/override_routes"
  },
  "POST /api/v1/admin/overrides/{override_id}/revoke": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "v1/override_routes"
  },
  "GET /api/v1/admin/sos": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/map_routes"
  },
  "GET /api/v1/admin/surveys": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/survey_routes"
  },
  "GET /api/v1/admin/surveys/stats": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/survey_routes"
  },
  "DELETE /api/v1/admin/users/{user_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/account_routes"
  },
  "PATCH /api/v1/admin/users/{user_id}/role": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "v1/account_routes"
  },
  "GET /api/v1/admin/worker-complaints": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "PATCH /api/v1/admin/worker-complaints/{complaint_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "GET /api/v1/admin/workers": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "POST /api/v1/admin/workers": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/admin/workers/leaderboard": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/reward_routes"
  },
  "GET /api/v1/admin/workers/locations": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/admin/workers/{worker_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "PATCH /api/v1/admin/workers/{worker_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/admin/workers/{worker_id}/complaint-summary": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "POST /api/v1/admin/workers/{worker_id}/deactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "POST /api/v1/admin/workers/{worker_id}/invitation": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/admin/workers/{worker_id}/location": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "POST /api/v1/admin/workers/{worker_id}/reactivate": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/admin/workers/{worker_id}/report": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/ai/issues/{issue_id}/translation": {
    "roles": [
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/ai_routes"
  },
  "POST /api/v1/ai/report-assist": {
    "roles": [
      "citizen",
      "admin"
    ],
    "surfaces": [],
    "router": "v1/ai_routes"
  },
  "POST /api/v1/ai/transcriptions": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/ai_routes"
  },
  "GET /api/v1/announcements": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/announcement_routes"
  },
  "POST /api/v1/auth/aadhaar/send-otp": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/aadhaar/verify": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/change-password": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "GET /api/v1/auth/check-phone": {
    "roles": null,
    "surfaces": [],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/forgot-password": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/google": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/login": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/logout": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/refresh": {
    "roles": null,
    "surfaces": [],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/register": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/reset-password": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/send-otp": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/auth/verify-otp": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/auth_routes"
  },
  "POST /api/v1/chat": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/chat_routes"
  },
  "GET /api/v1/custom-issue-types": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/custom_issue_type_routes"
  },
  "GET /api/v1/issues": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/issues": {
    "roles": [
      "citizen",
      "admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/following": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/nearby": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/search": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/sla/dashboard": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/sla/{issue_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/ward-health": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/{issue_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "PATCH /api/v1/issues/{issue_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "DELETE /api/v1/issues/{issue_id}/bookmark": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_feedback_routes"
  },
  "PUT /api/v1/issues/{issue_id}/bookmark": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_feedback_routes"
  },
  "GET /api/v1/issues/{issue_id}/comments": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/issue_comment_routes"
  },
  "POST /api/v1/issues/{issue_id}/comments": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_comment_routes"
  },
  "DELETE /api/v1/issues/{issue_id}/comments/{comment_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_comment_routes"
  },
  "GET /api/v1/issues/{issue_id}/disputes": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/dispute_routes"
  },
  "POST /api/v1/issues/{issue_id}/disputes": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/dispute_routes"
  },
  "POST /api/v1/issues/{issue_id}/disputes/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/dispute_routes"
  },
  "POST /api/v1/issues/{issue_id}/flags": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_feedback_routes"
  },
  "DELETE /api/v1/issues/{issue_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/issues/{issue_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "POST /api/v1/issues/{issue_id}/reopen": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "GET /api/v1/issues/{issue_id}/survey": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/survey_routes"
  },
  "POST /api/v1/issues/{issue_id}/survey": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/survey_routes"
  },
  "GET /api/v1/issues/{issue_id}/timeline": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/issue_routes"
  },
  "DELETE /api/v1/issues/{issue_id}/upvote": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_feedback_routes"
  },
  "PUT /api/v1/issues/{issue_id}/upvote": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/issue_feedback_routes"
  },
  "GET /api/v1/locations/districts": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "POST /api/v1/locations/districts": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "DELETE /api/v1/locations/districts/{district_id}": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "PATCH /api/v1/locations/districts/{district_id}": {
    "roles": [
      "admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/districts/{district_id}/talukas": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "POST /api/v1/locations/districts/{district_id}/talukas": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/geocode": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/nearby-ward": {
    "roles": null,
    "surfaces": [
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/reverse-geocode": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/suggest": {
    "roles": null,
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "DELETE /api/v1/locations/talukas/{taluka_id}": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "PATCH /api/v1/locations/talukas/{taluka_id}": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/talukas/{taluka_id}/wards": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "POST /api/v1/locations/talukas/{taluka_id}/wards": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "GET /api/v1/locations/tree": {
    "roles": null,
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/location_routes"
  },
  "DELETE /api/v1/locations/wards/{ward_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "PATCH /api/v1/locations/wards/{ward_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [
      "admin"
    ],
    "router": "v1/location_routes"
  },
  "POST /api/v1/locations/wards/{ward_id}/geocode": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "v1/location_routes"
  },
  "DELETE /api/v1/me": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "GET /api/v1/me": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "PATCH /api/v1/me": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "GET /api/v1/me/export": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "DELETE /api/v1/me/notifications": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "GET /api/v1/me/notifications": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "GET /api/v1/me/notifications/count": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "POST /api/v1/me/notifications/read-all": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "DELETE /api/v1/me/notifications/{notification_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "POST /api/v1/me/notifications/{notification_id}/read": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/notification_routes"
  },
  "POST /api/v1/me/phone/send-otp": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "POST /api/v1/me/phone/verify": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "admin",
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "POST /api/v1/me/photo": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/profile_routes"
  },
  "GET /api/v1/me/providers": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/profile_routes"
  },
  "GET /api/v1/me/surveys": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "v1/survey_routes"
  },
  "GET /api/v1/me/ward-subscriptions": {
    "roles": [
      "citizen"
    ],
    "surfaces": [],
    "router": "v1/ward_subscription_routes"
  },
  "DELETE /api/v1/me/ward-subscriptions/{ward_id}": {
    "roles": [
      "citizen"
    ],
    "surfaces": [],
    "router": "v1/ward_subscription_routes"
  },
  "PUT /api/v1/me/ward-subscriptions/{ward_id}": {
    "roles": [
      "citizen"
    ],
    "surfaces": [],
    "router": "v1/ward_subscription_routes"
  },
  "GET /api/v1/public/issues/map": {
    "roles": null,
    "surfaces": [],
    "router": "v1/public_routes"
  },
  "GET /api/v1/public/leaderboard": {
    "roles": null,
    "surfaces": [],
    "router": "v1/public_routes"
  },
  "GET /api/v1/rewards/badges": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/reward_routes"
  },
  "GET /api/v1/rewards/leaderboard": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/reward_routes"
  },
  "GET /api/v1/rewards/me": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/reward_routes"
  },
  "POST /api/v1/setup/admin": {
    "roles": null,
    "surfaces": [],
    "router": "v1/setup_routes"
  },
  "GET /api/v1/setup/status": {
    "roles": null,
    "surfaces": [],
    "router": "v1/setup_routes"
  },
  "POST /api/v1/sync": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/sync_routes"
  },
  "GET /api/v1/worker-complaints": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "POST /api/v1/worker-complaints": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "POST /api/v1/worker-complaints/{complaint_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_complaint_routes"
  },
  "PUT /api/v1/workers/me/availability": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "PUT /api/v1/workers/me/location": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/workers/me/shifts": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "DELETE /api/v1/workers/me/shifts/{day_of_week}": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "PUT /api/v1/workers/me/shifts/{day_of_week}": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_routes"
  },
  "GET /api/v1/workers/me/stats": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "GET /api/v1/workers/me/tasks": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "GET /api/v1/workers/me/tasks/history": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "POST /api/v1/workers/me/tasks/{issue_id}/accept": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "POST /api/v1/workers/me/tasks/{issue_id}/block": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "POST /api/v1/workers/me/tasks/{issue_id}/reject": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "POST /api/v1/workers/me/tasks/{issue_id}/resolve": {
    "roles": [
      "worker"
    ],
    "surfaces": [],
    "router": "v1/worker_task_routes"
  },
  "POST /auth/aadhar/send-otp": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/aadhar/verify": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "DELETE /auth/account": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/change-password": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "GET /auth/check-phone": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/forgot-password": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/google": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/login": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/logout": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "GET /auth/me": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "GET /auth/me/export": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/phone/change/send-otp": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/phone/change/verify": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "PUT /auth/profile": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/profile/photo": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "GET /auth/providers": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/refresh": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/register": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/reset-password": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/send-otp": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "POST /auth/verify-otp": {
    "roles": null,
    "surfaces": [],
    "router": "auth"
  },
  "GET /badges": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "rewards"
  },
  "POST /chat": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "chat"
  },
  "GET /health/": {
    "roles": null,
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /health/integrity": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /health/live": {
    "roles": null,
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /health/pool": {
    "roles": null,
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /health/ready": {
    "roles": null,
    "surfaces": [],
    "router": "health_routes"
  },
  "GET /issues": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues": {
    "roles": [
      "citizen",
      "admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/custom-types": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /issues/following": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/nearby": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/search": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "features"
  },
  "GET /issues/sla/dashboard": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/sla/{issue_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues/transcribe": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/ward-health": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/{issue_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "PATCH /issues/{issue_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "DELETE /issues/{issue_id}/bookmark": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /issues/{issue_id}/bookmark": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /issues/{issue_id}/comments": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues/{issue_id}/comments": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "DELETE /issues/{issue_id}/comments/{comment_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues/{issue_id}/dispute": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /issues/{issue_id}/dispute/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /issues/{issue_id}/disputes": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /issues/{issue_id}/flag": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "features"
  },
  "DELETE /issues/{issue_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues/{issue_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "POST /issues/{issue_id}/reopen": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "GET /issues/{issue_id}/survey": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "POST /issues/{issue_id}/survey": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /issues/{issue_id}/timeline": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "issues"
  },
  "DELETE /issues/{issue_id}/upvote": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "features"
  },
  "POST /issues/{issue_id}/upvote": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "features"
  },
  "GET /leaderboard/citizens": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "rewards"
  },
  "GET /leaderboard/workers": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "rewards"
  },
  "GET /locations/districts": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "POST /locations/districts": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "DELETE /locations/districts/{district_id}": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "PATCH /locations/districts/{district_id}": {
    "roles": [
      "admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "GET /locations/districts/{district_id}/talukas": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "POST /locations/districts/{district_id}/talukas": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "GET /locations/nearby-ward": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "GET /locations/suggest": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "DELETE /locations/talukas/{taluka_id}": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "PATCH /locations/talukas/{taluka_id}": {
    "roles": [
      "admin",
      "district_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "GET /locations/talukas/{taluka_id}/wards": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "POST /locations/talukas/{taluka_id}/wards": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "GET /locations/tree": {
    "roles": null,
    "surfaces": [],
    "router": "locations"
  },
  "DELETE /locations/wards/{ward_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "PATCH /locations/wards/{ward_id}": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "POST /locations/wards/{ward_id}/geocode": {
    "roles": [
      "admin",
      "district_admin",
      "taluka_admin"
    ],
    "surfaces": [],
    "router": "locations"
  },
  "GET /me/bookmarks": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /me/complaints": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "complaints"
  },
  "DELETE /me/notifications": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "GET /me/notifications": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "GET /me/notifications/count": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "POST /me/notifications/read-all": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "DELETE /me/notifications/{notification_id}": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "POST /me/notifications/{notification_id}/read": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "notifications"
  },
  "GET /me/rewards": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "rewards"
  },
  "GET /me/subscriptions": {
    "roles": [
      "citizen"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "POST /me/subscriptions": {
    "roles": [
      "citizen"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "DELETE /me/subscriptions/{ward_id}": {
    "roles": [
      "citizen"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "GET /me/surveys": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [],
    "router": "citizen_features"
  },
  "GET /public/issues/map": {
    "roles": null,
    "surfaces": [],
    "router": "public"
  },
  "GET /public/leaderboard": {
    "roles": null,
    "surfaces": [
      "admin"
    ],
    "router": "public"
  },
  "POST /setup/admin": {
    "roles": null,
    "surfaces": [],
    "router": "setup"
  },
  "GET /setup/status": {
    "roles": null,
    "surfaces": [],
    "router": "setup"
  },
  "POST /sync": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "sync"
  },
  "PUT /workers/availability": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "POST /workers/complaints": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "complaints"
  },
  "POST /workers/complaints/{complaint_id}/photos": {
    "roles": [
      "citizen",
      "worker",
      "admin",
      "district_admin",
      "taluka_admin",
      "ward_admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "complaints"
  },
  "GET /workers/leaderboard": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "PUT /workers/location": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "GET /workers/shifts": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "POST /workers/shifts": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "DELETE /workers/shifts/{day_of_week}": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "features"
  },
  "GET /workers/stats": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "PUT /workers/status": {
    "roles": [
      "worker",
      "admin"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "GET /workers/tasks": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "GET /workers/tasks/history": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "POST /workers/tasks/{issue_id}/accept": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "POST /workers/tasks/{issue_id}/block": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "POST /workers/tasks/{issue_id}/reject": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  },
  "POST /workers/tasks/{issue_id}/resolve": {
    "roles": [
      "worker"
    ],
    "surfaces": [
      "mobile"
    ],
    "router": "workers"
  }
};

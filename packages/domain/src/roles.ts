/**
 * User roles, lowest to highest privilege, as the backend's `user_role` enum
 * names them. The labels used to be copied into four admin files.
 */
export const USER_ROLES = [
  'citizen',
  'worker',
  'ward_admin',
  'taluka_admin',
  'district_admin',
  'admin',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  citizen: 'Citizen',
  worker: 'Worker',
  ward_admin: 'Ward Admin',
  taluka_admin: 'Taluka Admin',
  district_admin: 'District Admin',
  admin: 'Super Admin',
};

/** The display name for a role, or the raw value for one this version does not know. */
export function getRoleLabel(role: string | null | undefined): string {
  if (!role) return '';
  return (ROLE_LABELS as Record<string, string>)[role] ?? role;
}

import type { AppLanguage } from './languages';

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

/** The role names in the mobile app's three languages; English is the map above. */
export const ROLE_LABELS_BY_LANGUAGE: Record<AppLanguage, Record<UserRole, string>> = {
  en: ROLE_LABELS,
  gu: {
    citizen: 'નાગરિક',
    worker: 'કર્મચારી',
    ward_admin: 'વોર્ડ એડમિન',
    taluka_admin: 'તાલુકા એડમિન',
    district_admin: 'જિલ્લા એડમિન',
    admin: 'સુપર એડમિન',
  },
  hi: {
    citizen: 'नागरिक',
    worker: 'कर्मचारी',
    ward_admin: 'वार्ड एडमिन',
    taluka_admin: 'तालुका एडमिन',
    district_admin: 'ज़िला एडमिन',
    admin: 'सुपर एडमिन',
  },
};

/**
 * The display name for a role, or the raw value for one this version does not know. Without
 * `language` it is English, as the admin console shows it.
 */
export function getRoleLabel(role: string | null | undefined, language?: AppLanguage | string | null): string {
  if (!role) return '';
  const translated = language ? ROLE_LABELS_BY_LANGUAGE[language as AppLanguage]?.[role as UserRole] : undefined;
  return translated ?? (ROLE_LABELS as Record<string, string>)[role] ?? role;
}

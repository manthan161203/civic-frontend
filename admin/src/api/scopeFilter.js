/**
 * The roles a given admin is permitted to create or assign.
 *
 * Encoded once rather than inline in two components. A super-admin cannot
 * create another super-admin here by design — that is a bootstrap operation,
 * not a console one.
 *
 * @param {{ role?: string }|null} user
 * @returns {string[]}
 */
export function creatableRoles(user) {
  return (
    {
      admin: ['district_admin', 'taluka_admin', 'ward_admin'],
      district_admin: ['taluka_admin', 'ward_admin'],
      taluka_admin: ['ward_admin'],
    }[user?.role] ?? []
  );
}

/**
 * Which jurisdiction fields a role actually needs.
 *
 * Used to decide which selects to show, and which are required — a
 * district_admin has no ward, so demanding one is asking for a value the
 * backend would ignore.
 *
 * @param {string} role
 * @returns {{ district: boolean, taluka: boolean, ward: boolean }}
 */
export function scopeFieldsFor(role) {
  return {
    district: role !== 'admin',
    taluka: role === 'taluka_admin' || role === 'ward_admin',
    ward: role === 'ward_admin',
  };
}

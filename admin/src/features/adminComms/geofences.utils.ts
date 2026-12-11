/**
 * Pure helpers for the Geofences page.
 */

interface ZonePage<Zone extends { id: string }> {
  items: Zone[];
  total: number;
  page?: number;
  size?: number;
}

/**
 * The page with one zone taken out and the total lowered to match, so the header count drops
 * at once instead of waiting for (or missing) the refetch. A zone not on the page changes nothing.
 */
export function removeZoneFromPage<Zone extends { id: string }>(
  zonePage: ZonePage<Zone> | undefined,
  zoneId: string,
): ZonePage<Zone> | undefined {
  if (!zonePage || !zonePage.items.some((zone) => zone.id === zoneId)) return zonePage;
  return {
    ...zonePage,
    items: zonePage.items.filter((zone) => zone.id !== zoneId),
    total: Math.max(0, zonePage.total - 1),
  };
}

/** The page to show after a delete: one back when the last zone on a later page went. */
export function findPageAfterDelete(page: number, itemsLeftOnPage: number): number {
  return itemsLeftOnPage === 0 && page > 1 ? page - 1 : page;
}

export interface ZoneFormValues {
  name: string;
  latitude: string;
  longitude: string;
  radius_km: string;
}

/** The request body for a zone form, or the first thing wrong with it in plain words. */
export function parseZoneForm(
  values: ZoneFormValues,
): { zone: { name: string; latitude: number; longitude: number; radius_km: number } } | { error: string } {
  const latitude = Number.parseFloat(values.latitude);
  const longitude = Number.parseFloat(values.longitude);
  const radiusKm = Number.parseFloat(values.radius_km);
  if (!values.name.trim()) return { error: 'Give the zone a name.' };
  if (Number.isNaN(latitude) || latitude < -90 || latitude > 90) {
    return { error: 'Latitude must be between -90 and 90.' };
  }
  if (Number.isNaN(longitude) || longitude < -180 || longitude > 180) {
    return { error: 'Longitude must be between -180 and 180.' };
  }
  if (Number.isNaN(radiusKm) || radiusKm <= 0) return { error: 'The radius must be more than 0 km.' };
  return { zone: { name: values.name.trim(), latitude, longitude, radius_km: radiusKm } };
}

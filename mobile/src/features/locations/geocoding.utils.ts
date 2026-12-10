import { logger } from '../../utils/logger';
import { locationsApi } from './locations.api';

/**
 * The address at a point, for filling an address field; null when none is known or the lookup
 * fails. A missing address never blocks the form: the citizen can type one.
 */
export async function findAddressAt(latitude: number, longitude: number): Promise<string | null> {
  try {
    const place = await locationsApi.reverseGeocode(latitude, longitude);
    return place?.display_name ?? null;
  } catch (error) {
    logger.warn('Geocoding', 'Reverse lookup failed', error);
    return null;
  }
}

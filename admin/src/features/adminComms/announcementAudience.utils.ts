/**
 * Who an admin may address with an announcement, and where the form starts.
 *
 * The server decides (`admin_announcement_service`): only the super admin posts state-wide, and
 * every other admin posts only to places inside their own area. The form offers the same choices
 * so it never builds an announcement that comes back refused.
 */

import { EMPTY_PLACE, type PlaceValue } from '@/components/ui/placePicker.utils';

export type AnnouncementScope = 'state' | 'district' | 'taluka' | 'ward';

interface AudienceUser {
  role?: string | null;
  district_id?: string | null;
  taluka_id?: string | null;
  ward_id?: string | null;
}

const AUDIENCES_BY_ROLE: Readonly<Record<string, readonly AnnouncementScope[]>> = {
  admin: ['state', 'district', 'taluka', 'ward'],
  district_admin: ['district', 'taluka', 'ward'],
  taluka_admin: ['taluka', 'ward'],
  ward_admin: ['ward'],
};

/** The audiences this admin may pick, broadest first. None for anyone who is not an admin. */
export function listAnnouncementAudiences(user: AudienceUser | null | undefined): AnnouncementScope[] {
  return [...(AUDIENCES_BY_ROLE[user?.role ?? ''] ?? [])];
}

/**
 * Where a new announcement starts: a scoped admin's own level and place, so publishing without
 * changing anything reaches only their own area. The super admin starts on a district with none
 * picked, so a state-wide notice is always a deliberate choice.
 */
export function buildDefaultAudience(user: AudienceUser | null | undefined): {
  scope: AnnouncementScope;
  place: PlaceValue;
} {
  const own: PlaceValue = {
    districtId: user?.district_id ?? '',
    talukaId: user?.taluka_id ?? '',
    wardId: user?.ward_id ?? '',
  };
  if (user?.role === 'district_admin') return { scope: 'district', place: { ...own, talukaId: '', wardId: '' } };
  if (user?.role === 'taluka_admin') return { scope: 'taluka', place: { ...own, wardId: '' } };
  if (user?.role === 'ward_admin') return { scope: 'ward', place: own };
  return { scope: 'district', place: EMPTY_PLACE };
}

/** The place with every level below `scope` cleared, for when the audience is narrowed or widened. */
export function trimPlaceToScope(place: PlaceValue, scope: AnnouncementScope): PlaceValue {
  if (scope === 'state') return EMPTY_PLACE;
  if (scope === 'district') return { districtId: place.districtId, talukaId: '', wardId: '' };
  if (scope === 'taluka') return { ...place, wardId: '' };
  return place;
}

/** The question the publish confirm asks, naming everyone who will get the push. */
export function buildPublishQuestion(scope: AnnouncementScope, placeName: string | null | undefined): string {
  if (scope === 'state') return 'Publish to everyone in the state?';
  return `Publish to everyone in ${placeName || `the chosen ${scope}`}?`;
}

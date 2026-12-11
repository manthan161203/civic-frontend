/**
 * The announcement form offered Statewide, and every district, to every admin, and opened on
 * Statewide (B23, B78). The server refuses all but the admin's own area, so the form now offers
 * only that and starts there.
 */

import {
  buildDefaultAudience,
  buildPublishQuestion,
  listAnnouncementAudiences,
  trimPlaceToScope,
} from '@/features/adminComms/announcementAudience.utils';

const PLACE = { districtId: 'district-1', talukaId: 'taluka-1', wardId: 'ward-1' };
const WARD_ADMIN = { role: 'ward_admin', district_id: 'district-1', taluka_id: 'taluka-1', ward_id: 'ward-1' };

describe('listAnnouncementAudiences', () => {
  it.each([
    ['admin', ['state', 'district', 'taluka', 'ward']],
    ['district_admin', ['district', 'taluka', 'ward']],
    ['taluka_admin', ['taluka', 'ward']],
    ['ward_admin', ['ward']],
    ['citizen', []],
  ])('offers a %s only the audiences the server accepts', (role, audiences) => {
    expect(listAnnouncementAudiences({ role })).toEqual(audiences);
  });

  it('offers nothing without a user', () => {
    expect(listAnnouncementAudiences(null)).toEqual([]);
  });
});

describe('buildDefaultAudience', () => {
  it('starts a ward admin on their own ward', () => {
    expect(buildDefaultAudience(WARD_ADMIN)).toEqual({ scope: 'ward', place: PLACE });
  });

  it('starts a taluka admin on their taluka and a district admin on their district', () => {
    expect(buildDefaultAudience({ ...WARD_ADMIN, role: 'taluka_admin', ward_id: null })).toEqual({
      scope: 'taluka',
      place: { districtId: 'district-1', talukaId: 'taluka-1', wardId: '' },
    });
    expect(buildDefaultAudience({ ...WARD_ADMIN, role: 'district_admin' })).toEqual({
      scope: 'district',
      place: { districtId: 'district-1', talukaId: '', wardId: '' },
    });
  });

  it('never starts the super admin on Statewide', () => {
    const audience = buildDefaultAudience({ role: 'admin' });
    expect(audience.scope).not.toBe('state');
    expect(audience.place).toEqual({ districtId: '', talukaId: '', wardId: '' });
  });
});

it('clears the levels below a new audience', () => {
  expect(trimPlaceToScope(PLACE, 'district')).toEqual({ districtId: 'district-1', talukaId: '', wardId: '' });
  expect(trimPlaceToScope(PLACE, 'taluka')).toEqual({ ...PLACE, wardId: '' });
  expect(trimPlaceToScope(PLACE, 'ward')).toEqual(PLACE);
  expect(trimPlaceToScope(PLACE, 'state')).toEqual({ districtId: '', talukaId: '', wardId: '' });
});

it('restates the audience in the publish question', () => {
  expect(buildPublishQuestion('ward', 'ZZ Test Ward 1')).toBe('Publish to everyone in ZZ Test Ward 1?');
  expect(buildPublishQuestion('state', null)).toBe('Publish to everyone in the state?');
  expect(buildPublishQuestion('taluka', '')).toBe('Publish to everyone in the chosen taluka?');
});

/**
 * @civic/domain location helpers: the cascade, scope narrowing and names every
 * location picker in both apps is built from.
 */

import {
  filterLocationsInScope,
  findScopeName,
  findTalukas,
  findWardParentIds,
  findWardPath,
  findWards,
  formatWardLabel,
  pickLocationSelection,
} from '@civic/domain';

const RAIYA = { id: 'w-raiya', name: 'Raiya', ward_number: 2 };
const KALAVAD = { id: 'w-kalavad', name: 'Kalavad Road', ward_number: 1 };
const RAJKOT_TALUKA = { id: 't-rajkot', name: 'Rajkot', wards: [KALAVAD, RAIYA] };
const GONDAL = { id: 't-gondal', name: 'Gondal', wards: [] };
const RAJKOT = { id: 'd-rajkot', name: 'Rajkot', talukas: [GONDAL, RAJKOT_TALUKA] };
const SURAT = { id: 'd-surat', name: 'Surat', talukas: [] };
const TREE = [RAJKOT, SURAT];

describe('cascade lookups', () => {
  it('finds the talukas of a district and the wards of a taluka', () => {
    expect(findTalukas(TREE, 'd-rajkot')).toEqual([GONDAL, RAJKOT_TALUKA]);
    expect(findWards(TREE, 't-rajkot')).toEqual([KALAVAD, RAIYA]);
  });

  it('returns nothing for an unknown or empty selection', () => {
    expect(findTalukas(TREE, '')).toEqual([]);
    expect(findWards(TREE, 'missing')).toEqual([]);
    expect(findWardPath(TREE, null)).toBeNull();
  });

  it('finds the district and taluka a ward belongs to', () => {
    expect(findWardPath(TREE, 'w-raiya')).toEqual({ district: RAJKOT, taluka: RAJKOT_TALUKA, ward: RAIYA });
  });
});

describe('filterLocationsInScope', () => {
  it('shows everything to a super admin and to users who are not admins', () => {
    expect(filterLocationsInScope(TREE, { role: 'admin' }, 'district')).toEqual(TREE);
    expect(filterLocationsInScope(TREE, { role: 'citizen', district_id: 'd-surat' }, 'district')).toEqual(TREE);
  });

  it('pins a ward admin to their own branch at every level', () => {
    const wardAdmin = { role: 'ward_admin', district_id: 'd-rajkot', taluka_id: 't-rajkot', ward_id: 'w-raiya' };

    expect(filterLocationsInScope(TREE, wardAdmin, 'district')).toEqual([RAJKOT]);
    expect(filterLocationsInScope(RAJKOT.talukas, wardAdmin, 'taluka')).toEqual([RAJKOT_TALUKA]);
    expect(filterLocationsInScope(RAJKOT_TALUKA.wards, wardAdmin, 'ward')).toEqual([RAIYA]);
  });

  it('shows a district admin every taluka in their district', () => {
    const districtAdmin = { role: 'district_admin', district_id: 'd-rajkot', taluka_id: 't-gondal' };

    expect(filterLocationsInScope(RAJKOT.talukas, districtAdmin, 'taluka')).toEqual([GONDAL, RAJKOT_TALUKA]);
  });
});

describe('names', () => {
  it('names the unit a scoped admin runs, and nothing for anyone else', () => {
    expect(findScopeName(TREE, { role: 'district_admin', district_id: 'd-surat' })).toBe('Surat');
    expect(findScopeName(TREE, { role: 'taluka_admin', taluka_id: 't-gondal' })).toBe('Gondal');
    expect(findScopeName(TREE, { role: 'ward_admin', ward_id: 'w-raiya' })).toBe('Raiya');
    expect(findScopeName(TREE, { role: 'ward_admin', ward_id: 'gone' })).toBeNull();
    expect(findScopeName(TREE, { role: 'admin' })).toBeNull();
  });

  it('labels a ward with its number', () => {
    expect(formatWardLabel(RAIYA)).toBe('Raiya (Ward-2)');
  });
});

describe('pickLocationSelection (levels loaded one at a time)', () => {
  const DISTRICTS = [
    { id: 'd-rajkot', name: 'Rajkot' },
    { id: 'd-surat', name: 'Surat' },
  ];
  const TALUKAS = [
    { id: 't-gondal', name: 'Gondal', district_id: 'd-rajkot' },
    { id: 't-rajkot', name: 'Rajkot', district_id: 'd-rajkot' },
  ];
  const WARDS = [
    { id: 'w-kalavad', name: 'Kalavad Road', ward_number: 1, taluka_id: 't-rajkot' },
    { id: 'w-raiya', name: 'Raiya', ward_number: 2, taluka_id: 't-rajkot' },
  ];
  const LEVELS = { districts: DISTRICTS, talukas: TALUKAS, wards: WARDS };

  it('finds each saved level under its parent', () => {
    expect(pickLocationSelection(LEVELS, { district_id: 'd-rajkot', taluka_id: 't-rajkot', ward_id: 'w-raiya' })).toEqual({
      district: DISTRICTS[0],
      taluka: TALUKAS[1],
      ward: WARDS[1],
    });
  });

  it('stops at the first level that is missing, not loaded or not under its parent', () => {
    expect(pickLocationSelection(LEVELS, { district_id: 'd-surat', taluka_id: 't-rajkot', ward_id: 'w-raiya' })).toEqual({
      district: DISTRICTS[1],
      taluka: null,
      ward: null,
    });
    expect(
      pickLocationSelection({ ...LEVELS, wards: [] }, { district_id: 'd-rajkot', taluka_id: 't-rajkot', ward_id: 'w-raiya' }),
    ).toEqual({ district: DISTRICTS[0], taluka: TALUKAS[1], ward: null });
    expect(pickLocationSelection(LEVELS, null)).toEqual({ district: null, taluka: null, ward: null });
  });
});

describe('findWardParentIds', () => {
  const SUGGESTIONS = [
    { type: 'taluka', id: 'w-raiya', district_id: 'd-x', taluka_id: null },
    { type: 'ward', id: 'w-other', district_id: 'd-surat', taluka_id: 't-surat' },
    { type: 'ward', id: 'w-raiya', district_id: 'd-rajkot', taluka_id: 't-rajkot' },
  ];

  it("reads a ward's district and taluka from the match with its id", () => {
    expect(findWardParentIds(SUGGESTIONS, 'w-raiya')).toEqual({ district_id: 'd-rajkot', taluka_id: 't-rajkot' });
  });

  it('is null when the ward is not among the matches, or a match lacks its parents', () => {
    expect(findWardParentIds(SUGGESTIONS, 'w-missing')).toBeNull();
    expect(findWardParentIds([{ type: 'ward', id: 'w-raiya', district_id: null, taluka_id: 't' }], 'w-raiya')).toBeNull();
    expect(findWardParentIds(null, 'w-raiya')).toBeNull();
    expect(findWardParentIds(SUGGESTIONS, null)).toBeNull();
  });
});

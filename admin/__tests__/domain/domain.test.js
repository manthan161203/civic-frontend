/**
 * @civic/domain: the labels and checks both apps share. Run from the admin
 * suite because mobile has no test runner yet.
 */

import { ROLE_LABELS, USER_ROLES, getImageUrl, getRoleLabel, isValidEmail } from '@civic/domain';

describe('role labels', () => {
  it('labels every role the backend defines', () => {
    expect(Object.keys(ROLE_LABELS).sort()).toEqual([...USER_ROLES].sort());
  });

  it('falls back to the raw value for a role it does not know', () => {
    expect(getRoleLabel('ward_admin')).toBe('Ward Admin');
    expect(getRoleLabel('auditor')).toBe('auditor');
    expect(getRoleLabel(undefined)).toBe('');
  });
});

describe('isValidEmail', () => {
  it.each([
    ['citizen1@example.test', true],
    ['  padded@example.test  ', true],
    ['no-at-sign.example.test', false],
    ['two words@example.test', false],
    ['missing@tld', false],
  ])('%s -> %s', (email, expected) => {
    expect(isValidEmail(email)).toBe(expected);
  });
});

describe('getImageUrl', () => {
  it('prefixes a relative path with the API base and leaves absolute URLs alone', () => {
    expect(getImageUrl('/uploads/a.jpg', 'http://api.test/')).toBe('http://api.test/uploads/a.jpg');
    expect(getImageUrl('uploads/a.jpg', 'http://api.test')).toBe('http://api.test/uploads/a.jpg');
    expect(getImageUrl('https://cdn.test/a.jpg', 'http://api.test')).toBe('https://cdn.test/a.jpg');
    expect(getImageUrl(null, 'http://api.test')).toBeNull();
  });
});

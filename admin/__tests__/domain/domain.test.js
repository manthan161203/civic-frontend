/**
 * @civic/domain: the labels and checks both apps share. Run from the admin
 * suite because mobile has no test runner yet.
 */

import {
  ISSUE_TYPES,
  ISSUE_TYPE_LABELS,
  ROLE_LABELS,
  USER_ROLES,
  getImageUrl,
  getIssueTypeLabel,
  getRoleLabel,
  isValidEmail,
} from '@civic/domain';

import openapi from '../../../packages/api-types/openapi.json';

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

describe('issue types', () => {
  // The report screen once offered department names (roads, electricity), which
  // the backend refuses, so every report with the default choice failed with 422.
  it('are exactly the types the backend accepts', () => {
    expect([...ISSUE_TYPES].sort()).toEqual([...openapi.components.schemas.IssueTypeEnum.enum].sort());
    expect(Object.keys(ISSUE_TYPE_LABELS).sort()).toEqual([...ISSUE_TYPES].sort());
  });

  it('label an unknown type readably', () => {
    expect(getIssueTypeLabel('streetlight')).toBe('Streetlight');
    expect(getIssueTypeLabel('broken_bench')).toBe('broken bench');
    expect(getIssueTypeLabel(null)).toBe('');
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

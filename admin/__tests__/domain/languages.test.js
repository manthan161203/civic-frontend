/**
 * @civic/domain in the mobile app's three languages. The admin console stays English, so every
 * label function must read exactly as before when no language is given.
 */

import {
  APP_LANGUAGES,
  ISSUE_PRIORITIES,
  ISSUE_PRIORITY_LABELS_BY_LANGUAGE,
  ISSUE_STATUSES,
  ISSUE_STATUS_LABELS_BY_LANGUAGE,
  ISSUE_TYPES,
  ISSUE_TYPE_LABELS_BY_LANGUAGE,
  ROLE_LABELS_BY_LANGUAGE,
  USER_ROLES,
  formatRelativeTime,
  getIssuePriorityLabel,
  getIssueStatusLabel,
  getIssueTypeLabel,
  getLanguageNativeName,
  getLocaleTag,
  getRoleLabel,
  isAppLanguage,
} from '@civic/domain';

const GUJARATI_LETTERS = /[઀-૿]/;
const DEVANAGARI_LETTERS = /[ऀ-ॿ]/;

describe('the language list', () => {
  it('has English, Gujarati and Hindi, each named in its own script', () => {
    expect(APP_LANGUAGES.map((language) => language.code)).toEqual(['en', 'gu', 'hi']);
    expect(getLanguageNativeName('gu')).toBe('ગુજરાતી');
    expect(getLanguageNativeName('hi')).toBe('हिन्दी');
    expect(getLanguageNativeName('en')).toBe('English');
  });

  it('recognises only the three codes', () => {
    expect(isAppLanguage('gu')).toBe(true);
    expect(isAppLanguage('fr')).toBe(false);
    expect(isAppLanguage(null)).toBe(false);
  });

  it('gives an Indian locale tag, English for anything unknown', () => {
    expect(getLocaleTag('gu')).toBe('gu-IN');
    expect(getLocaleTag('hi')).toBe('hi-IN');
    expect(getLocaleTag(undefined)).toBe('en-IN');
    expect(getLocaleTag('fr')).toBe('en-IN');
  });
});

describe('labels without a language', () => {
  it('stay English, as the admin console shows them', () => {
    expect(getIssueTypeLabel('pothole')).toBe('Pothole');
    expect(getIssueStatusLabel('in_progress')).toBe('In progress');
    expect(getIssuePriorityLabel('urgent')).toBe('Urgent');
    expect(getRoleLabel('ward_admin')).toBe('Ward Admin');
    expect(getRoleLabel('mystery_role')).toBe('mystery_role');
  });

  it('read the same when English is asked for', () => {
    expect(getIssueTypeLabel('pothole', 'en')).toBe('Pothole');
    expect(getRoleLabel('admin', 'en')).toBe('Super Admin');
  });
});

describe('labels in Gujarati and Hindi', () => {
  it('translate an example of each kind', () => {
    expect(getIssueTypeLabel('garbage', 'gu')).toBe('કચરો');
    expect(getIssueTypeLabel('garbage', 'hi')).toBe('कचरा');
    expect(getIssueStatusLabel('closed', 'gu')).toBe('બંધ');
    expect(getIssuePriorityLabel('urgent', 'hi')).toBe('तत्काल');
    expect(getRoleLabel('citizen', 'gu')).toBe('નાગરિક');
  });

  it.each([
    ['issue types', ISSUE_TYPE_LABELS_BY_LANGUAGE, ISSUE_TYPES],
    ['statuses', ISSUE_STATUS_LABELS_BY_LANGUAGE, ISSUE_STATUSES],
    ['priorities', ISSUE_PRIORITY_LABELS_BY_LANGUAGE, ISSUE_PRIORITIES],
    ['roles', ROLE_LABELS_BY_LANGUAGE, USER_ROLES],
  ])('name every one of the %s in its own script', (_kind, labelsByLanguage, values) => {
    for (const value of values) {
      expect(labelsByLanguage.gu[value]).toMatch(GUJARATI_LETTERS);
      expect(labelsByLanguage.hi[value]).toMatch(DEVANAGARI_LETTERS);
    }
  });

  it('fall back to English, then the readable value, for one this version does not know', () => {
    expect(getIssueTypeLabel('street_light_pole', 'gu')).toBe('Street light pole');
    expect(getIssueStatusLabel('open', 'fr')).toBe('Open');
    expect(getRoleLabel('mystery_role', 'hi')).toBe('mystery_role');
  });
});

describe('relative time without Intl.RelativeTimeFormat (the Android engine)', () => {
  const now = new Date('2026-12-04T13:15:00Z');
  const realRelativeTimeFormat = Intl.RelativeTimeFormat;

  beforeEach(() => {
    delete Intl.RelativeTimeFormat;
  });

  afterEach(() => {
    Intl.RelativeTimeFormat = realRelativeTimeFormat;
  });

  it('says it in Gujarati', () => {
    expect(formatRelativeTime('2026-12-04T10:15:00Z', now, 'gu-IN')).toBe('3 કલાક પહેલાં');
    expect(formatRelativeTime('2026-12-03T13:15:00Z', now, 'gu-IN')).toBe('ગઈકાલે');
    expect(formatRelativeTime('2026-12-04T13:14:50Z', now, 'gu-IN')).toBe('હમણાં');
  });

  it('says it in Hindi, with the plural unit after a number other than one', () => {
    expect(formatRelativeTime('2026-12-04T10:15:00Z', now, 'hi-IN')).toBe('3 घंटे पहले');
    expect(formatRelativeTime('2026-12-04T12:15:00Z', now, 'hi-IN')).toBe('1 घंटा पहले');
    expect(formatRelativeTime('2026-12-06T13:15:00Z', now, 'hi-IN')).toBe('2 दिन में');
  });

  it('keeps English for English', () => {
    expect(formatRelativeTime('2026-12-04T10:15:00Z', now)).toBe('3 hours ago');
  });
});

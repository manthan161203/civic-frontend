/** @civic/domain labels, dates and phone numbers, as both apps show and send them. */

import {
  NO_DATE,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getIssuePriorityLabel,
  getIssueStatusLabel,
  getIssueTypeLabel,
  humanise,
  toE164IndianPhone,
  toLocalPhoneDigits,
} from '@civic/domain';

describe('labels', () => {
  it('name every status and priority, and humanise anything new', () => {
    expect(getIssueStatusLabel('in_progress')).toBe('In progress');
    expect(getIssuePriorityLabel('urgent')).toBe('Urgent');
    expect(getIssueStatusLabel('under_review_by_admin')).toBe('Under review by admin');
    expect(getIssueTypeLabel('street_light_pole')).toBe('Street light pole');
    expect(humanise('poor-resolution')).toBe('Poor resolution');
    expect(getIssueStatusLabel(undefined)).toBe('');
  });
});

describe('dates', () => {
  const moment = '2026-12-04T10:15:00Z';

  it('format a date and a date-time in Indian English', () => {
    expect(formatDate(moment)).toMatch(/04 Dec 2026/);
    expect(formatDateTime(moment)).toMatch(/04 Dec 2026/);
  });

  it('show a dash, not "Invalid Date", for a missing or broken value', () => {
    expect(formatDate(null)).toBe(NO_DATE);
    expect(formatDateTime('not a date')).toBe(NO_DATE);
  });

  it('say how long ago something happened', () => {
    const now = new Date('2026-12-04T13:15:00Z');
    expect(formatRelativeTime(moment, now)).toBe('3 hours ago');
    expect(formatRelativeTime('2026-12-04T13:14:50Z', now)).toBe('now');
    expect(formatRelativeTime('2026-12-06T13:15:00Z', now)).toBe('in 2 days');
  });
});

describe('phone numbers', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['919876543210', '+919876543210'],
  ])('turns %s into %s', (typed, e164) => {
    expect(toE164IndianPhone(typed)).toBe(e164);
  });

  it.each(['12345', '1234567890', '+1 415 555 0100', ''])('refuses %s', (typed) => {
    expect(toE164IndianPhone(typed)).toBeNull();
  });

  it('gives the ten local digits back for a form', () => {
    expect(toLocalPhoneDigits('+919876543210')).toBe('9876543210');
  });
});

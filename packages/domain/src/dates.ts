/**
 * Dates and times as both apps show them: Indian English by default, ready for Hindi and
 * Gujarati through the locale argument. The backend sends ISO 8601 in UTC; these show it in the
 * reader's own time zone.
 */

export const DEFAULT_LOCALE = 'en-IN';
/** Shown for a missing or unreadable date, instead of "Invalid Date". */
export const NO_DATE = '—';

const DATE_OPTIONS: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  ...DATE_OPTIONS,
  hour: '2-digit',
  minute: '2-digit',
};

type DateInput = string | number | Date | null | undefined;

function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `04 Dec 2026`. Extra options override the defaults (e.g. `{ weekday: 'short' }`). */
export function formatDate(
  value: DateInput,
  locale: string = DEFAULT_LOCALE,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const date = toDate(value);
  return date ? date.toLocaleDateString(locale, { ...DATE_OPTIONS, ...options }) : NO_DATE;
}

/** `04 Dec 2026, 03:45 pm`. */
export function formatDateTime(
  value: DateInput,
  locale: string = DEFAULT_LOCALE,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const date = toDate(value);
  return date ? date.toLocaleString(locale, { ...DATE_TIME_OPTIONS, ...options }) : NO_DATE;
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];
const JUST_NOW_SECONDS = 45;

type RelativeFormatter = { format: (value: number, unit: Intl.RelativeTimeFormatUnit) => string };

// What Intl.RelativeTimeFormat says for -1 and +1 with numeric: 'auto', in English.
const ADJACENT_WORDS: Partial<Record<Intl.RelativeTimeFormatUnit, [string, string]>> = {
  day: ['yesterday', 'tomorrow'],
  week: ['last week', 'next week'],
  month: ['last month', 'next month'],
  year: ['last year', 'next year'],
};

/**
 * English wording matching Intl.RelativeTimeFormat(numeric: 'auto'), for engines without it.
 * Hermes, the JavaScript engine of the Android app, has no Intl.RelativeTimeFormat, so every
 * "3 hours ago" threw and the issue lists fell into the error screen.
 */
const englishRelativeFormatter: RelativeFormatter = {
  format(value, unit) {
    if (value === 0 && unit === 'second') return 'now';
    const adjacent = ADJACENT_WORDS[unit];
    if (adjacent && (value === -1 || value === 1)) return adjacent[value === -1 ? 0 : 1];
    const count = Math.abs(value);
    const label = `${count} ${unit}${count === 1 ? '' : 's'}`;
    return value < 0 ? `${label} ago` : `in ${label}`;
  },
};

/** Unit names in one language: the form after "1", and the form after any other number. */
type UnitWords = Record<Intl.RelativeTimeFormatUnit, [string, string]>;

interface RelativeWords {
  now: string;
  units: Partial<UnitWords>;
  adjacent: Partial<Record<Intl.RelativeTimeFormatUnit, [string, string]>>;
  past: (count: number, unit: string) => string;
  future: (count: number, unit: string) => string;
}

/** The same wording for Gujarati and Hindi, for the Android app, whose engine cannot say it. */
const RELATIVE_WORDS_BY_LANGUAGE: Record<'gu' | 'hi', RelativeWords> = {
  gu: {
    now: 'હમણાં',
    units: {
      second: ['સેકન્ડ', 'સેકન્ડ'],
      minute: ['મિનિટ', 'મિનિટ'],
      hour: ['કલાક', 'કલાક'],
      day: ['દિવસ', 'દિવસ'],
      week: ['અઠવાડિયું', 'અઠવાડિયાં'],
      month: ['મહિનો', 'મહિના'],
      year: ['વર્ષ', 'વર્ષ'],
    },
    adjacent: {
      day: ['ગઈકાલે', 'આવતીકાલે'],
      week: ['ગયા અઠવાડિયે', 'આવતા અઠવાડિયે'],
      month: ['ગયા મહિને', 'આવતા મહિને'],
      year: ['ગયા વર્ષે', 'આવતા વર્ષે'],
    },
    past: (count, unit) => `${count} ${unit} પહેલાં`,
    future: (count, unit) => `${count} ${unit}માં`,
  },
  hi: {
    now: 'अभी',
    units: {
      second: ['सेकंड', 'सेकंड'],
      minute: ['मिनट', 'मिनट'],
      hour: ['घंटा', 'घंटे'],
      day: ['दिन', 'दिन'],
      week: ['हफ़्ता', 'हफ़्ते'],
      month: ['महीना', 'महीने'],
      year: ['साल', 'साल'],
    },
    adjacent: {
      day: ['कल', 'कल'],
      week: ['पिछले हफ़्ते', 'अगले हफ़्ते'],
      month: ['पिछले महीने', 'अगले महीने'],
      year: ['पिछले साल', 'अगले साल'],
    },
    past: (count, unit) => `${count} ${unit} पहले`,
    future: (count, unit) => `${count} ${unit} में`,
  },
};

function buildWordsFormatter(words: RelativeWords): RelativeFormatter {
  return {
    format(value, unit) {
      if (value === 0 && unit === 'second') return words.now;
      const adjacent = words.adjacent[unit];
      if (adjacent && (value === -1 || value === 1)) return adjacent[value === -1 ? 0 : 1];
      const count = Math.abs(value);
      const [singular, plural] = words.units[unit] ?? [unit, unit];
      const unitWord = count === 1 ? singular : plural;
      return value < 0 ? words.past(count, unitWord) : words.future(count, unitWord);
    },
  };
}

function relativeFormatter(locale: string): RelativeFormatter {
  if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  }
  const language = locale.slice(0, 2);
  if (language === 'gu' || language === 'hi') return buildWordsFormatter(RELATIVE_WORDS_BY_LANGUAGE[language]);
  return englishRelativeFormatter;
}

/**
 * `3 hours ago`, `in 2 days`, `now` (under 45 seconds), in the reader's locale (`gu-IN`,
 * `hi-IN`: `getLocaleTag(language)`).
 */
export function formatRelativeTime(
  value: DateInput,
  now: Date = new Date(),
  locale: string = DEFAULT_LOCALE,
): string {
  const date = toDate(value);
  if (!date) return NO_DATE;
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const format = relativeFormatter(locale);
  if (Math.abs(seconds) < JUST_NOW_SECONDS) return format.format(0, 'second');
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) {
      return format.format(Math.round(seconds / unitSeconds), unit);
    }
  }
  return format.format(Math.round(seconds / 60), 'minute');
}

/**
 * The translation function: a key, optional `{name}` parameters, and plurals by `count`.
 *
 *   translate('gu', 'common.actions.tryAgain')                    → "ફરી પ્રયાસ કરો"
 *   translate('en', 'components.tabBar.newCount', { label, count: 3 })
 *     reads `newCount_other` ("{label}, {count} new"), or `newCount_one` when count is 1
 *
 * A key the language lacks falls back to English, then to the key itself, so a gap shows as a
 * readable key rather than a blank. In development each gap is logged once.
 */

import type { AppLanguage } from '@civic/domain';

import { logger } from '../utils/logger';
import { DICTIONARIES, type DictionaryTree, type Namespace } from './dictionaries';

/** Values for `{name}` placeholders; `count` also picks the `_one` or `_other` key. */
export type TranslationParams = Readonly<Record<string, string | number | null | undefined>>;

export type Translate = (key: string, params?: TranslationParams) => string;

const FALLBACK_LANGUAGE: AppLanguage = 'en';
const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Gujarati and Hindi use the same split as English for the app's wording: "1 hour", "0 hours",
 * "2 hours" (CLDR puts 0 with 1 for both, but the plural reads naturally after 0 too).
 */
function buildPluralKey(key: string, count: number): string {
  return `${key}_${count === 1 ? 'one' : 'other'}`;
}

function findText(language: AppLanguage, key: string): string | undefined {
  const [namespace, ...path] = key.split('.');
  let node: string | DictionaryTree | undefined = DICTIONARIES[language][namespace as Namespace];
  for (const part of path) {
    if (node === undefined || typeof node === 'string') return undefined;
    node = node[part];
  }
  return typeof node === 'string' && node !== '' ? node : undefined;
}

function findTextWithPlural(language: AppLanguage, key: string, params?: TranslationParams): string | undefined {
  const count = params?.count;
  if (typeof count === 'number') {
    const pluralText = findText(language, buildPluralKey(key, count));
    if (pluralText !== undefined) return pluralText;
  }
  return findText(language, key);
}

function interpolate(text: string, params?: TranslationParams): string {
  if (!params) return text;
  return text.replace(PLACEHOLDER, (placeholder, name: string) => {
    const value = params[name];
    return value === undefined || value === null ? placeholder : String(value);
  });
}

const reportedGaps = new Set<string>();

function reportGap(language: AppLanguage, key: string, hasEnglish: boolean) {
  if (!__DEV__) return;
  const gapId = `${language}:${key}`;
  if (reportedGaps.has(gapId)) return;
  reportedGaps.add(gapId);
  logger.warn(
    'i18n',
    hasEnglish ? `No ${language} text for "${key}"; showing English` : `No text for "${key}" in any language`,
  );
}

export function translate(language: AppLanguage, key: string, params?: TranslationParams): string {
  const text = findTextWithPlural(language, key, params);
  if (text !== undefined) return interpolate(text, params);
  const englishText = language === FALLBACK_LANGUAGE ? undefined : findTextWithPlural(FALLBACK_LANGUAGE, key, params);
  reportGap(language, key, englishText !== undefined);
  return interpolate(englishText ?? key, params);
}

/**
 * A translated sentence split around one placeholder, for a value drawn in its own style inside
 * the sentence (a bold name). Each language puts the value where its grammar needs it:
 *
 *   const [before, after] = splitAtPlaceholder(t('common.adminBlocked.signedInAsRole'), 'role');
 *   <Text>{before}<Text style={bold}>{roleLabel}</Text>{after}</Text>
 */
export function splitAtPlaceholder(text: string, name: string): [string, string] {
  const placeholder = `{${name}}`;
  const index = text.indexOf(placeholder);
  if (index === -1) return [text, ''];
  return [text.slice(0, index), text.slice(index + placeholder.length)];
}

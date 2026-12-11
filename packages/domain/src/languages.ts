/**
 * The languages the mobile app speaks, as the backend's `users.language` stores them. The one
 * list: the setup screen, the profile sheets and the voice note picker all show it, each name in
 * its own script so a reader finds their language without reading English. The admin console
 * stays in English.
 */
export const APP_LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English', localeTag: 'en-IN' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', localeTag: 'gu-IN' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', localeTag: 'hi-IN' },
] as const;

export type AppLanguage = (typeof APP_LANGUAGES)[number]['code'];

export const DEFAULT_LANGUAGE: AppLanguage = 'en';

const LANGUAGE_CODES: readonly string[] = APP_LANGUAGES.map((language) => language.code);

/** True for `en`, `gu` and `hi`; false for anything else, including `null`. */
export function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && LANGUAGE_CODES.includes(value);
}

/** The BCP 47 tag dates and numbers are formatted with: `gu-IN`; English for anything unknown. */
export function getLocaleTag(language?: string | null): string {
  return APP_LANGUAGES.find((candidate) => candidate.code === language)?.localeTag ?? APP_LANGUAGES[0].localeTag;
}

/** The language's own name in its own script (`ગુજરાતી`), or the code for an unknown one. */
export function getLanguageNativeName(language: string | null | undefined): string {
  if (!language) return '';
  return APP_LANGUAGES.find((candidate) => candidate.code === language)?.nativeName ?? language;
}

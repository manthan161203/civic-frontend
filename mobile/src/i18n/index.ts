/**
 * The app's translations (README.md in this folder): `useT()` in components, `t()` elsewhere,
 * one JSON dictionary per namespace per language under locales/.
 */

export { APP_LANGUAGES, getLocaleTag, isAppLanguage } from '@civic/domain';
export type { AppLanguage } from '@civic/domain';
export { useLanguageStore } from './language.store';
export { getLanguage, setLanguage, t, useLanguage, useLocaleTag, useT } from './useT';
export { splitAtPlaceholder, translate } from './translate';
export type { Translate, TranslationParams } from './translate';

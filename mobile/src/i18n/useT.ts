import { useCallback } from 'react';
import { getLocaleTag, type AppLanguage } from '@civic/domain';

import { useLanguageStore } from './language.store';
import { translate, type Translate, type TranslationParams } from './translate';

/**
 * `t` for a component: `const t = useT();` then `t('common.actions.save')`. The component
 * redraws when the language changes, and `t` changes with it.
 */
export function useT(): Translate {
  const language = useLanguageStore((state) => state.language);
  return useCallback((key: string, params?: TranslationParams) => translate(language, key, params), [language]);
}

/** The current language in a component, for the domain labels: `getIssueTypeLabel(type, language)`. */
export function useLanguage(): AppLanguage {
  return useLanguageStore((state) => state.language);
}

/** The locale tag for dates and numbers in a component: `formatDate(value, localeTag)`. */
export function useLocaleTag(): string {
  return getLocaleTag(useLanguageStore((state) => state.language));
}

/**
 * `t` outside a component (a toast from a catch block, a confirm dialog). It reads the language
 * at the moment it is called, so never keep its result in a module-level constant.
 */
export function t(key: string, params?: TranslationParams): string {
  return translate(useLanguageStore.getState().language, key, params);
}

/** The current language outside a component. */
export function getLanguage(): AppLanguage {
  return useLanguageStore.getState().language;
}

/** Switch the app's language now; the choice is remembered on this device. */
export function setLanguage(language: string | null | undefined): void {
  useLanguageStore.getState().setLanguage(language);
}

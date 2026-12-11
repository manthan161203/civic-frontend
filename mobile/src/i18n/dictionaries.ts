/**
 * Every dictionary, one JSON file per namespace per language (locales/<language>/<namespace>.json).
 * A key's first part names its file: `citizen.home.searchPlaceholder` is `home.searchPlaceholder`
 * in locales/<language>/citizen.json. A new namespace is a new file in all three folders, added
 * here and to NAMESPACES in scripts/check-i18n.mjs.
 */

import type { AppLanguage } from '@civic/domain';

import authEn from './locales/en/auth.json';
import citizenEn from './locales/en/citizen.json';
import issueEn from './locales/en/issue.json';
import commonEn from './locales/en/common.json';
import componentsEn from './locales/en/components.json';
import navEn from './locales/en/nav.json';
import workerEn from './locales/en/worker.json';
import authGu from './locales/gu/auth.json';
import citizenGu from './locales/gu/citizen.json';
import issueGu from './locales/gu/issue.json';
import commonGu from './locales/gu/common.json';
import componentsGu from './locales/gu/components.json';
import navGu from './locales/gu/nav.json';
import workerGu from './locales/gu/worker.json';
import authHi from './locales/hi/auth.json';
import citizenHi from './locales/hi/citizen.json';
import issueHi from './locales/hi/issue.json';
import commonHi from './locales/hi/common.json';
import componentsHi from './locales/hi/components.json';
import navHi from './locales/hi/nav.json';
import workerHi from './locales/hi/worker.json';

/** Nested keys down to the text. */
export interface DictionaryTree {
  readonly [key: string]: string | DictionaryTree;
}

export const NAMESPACES = ['common', 'nav', 'auth', 'citizen', 'issue', 'worker', 'components'] as const;

export type Namespace = (typeof NAMESPACES)[number];

export const DICTIONARIES: Readonly<Record<AppLanguage, Readonly<Record<Namespace, DictionaryTree>>>> = {
  en: {
    common: commonEn,
    nav: navEn,
    auth: authEn,
    citizen: citizenEn,
    issue: issueEn,
    worker: workerEn,
    components: componentsEn,
  },
  gu: {
    common: commonGu,
    nav: navGu,
    auth: authGu,
    citizen: citizenGu,
    issue: issueGu,
    worker: workerGu,
    components: componentsGu,
  },
  hi: {
    common: commonHi,
    nav: navHi,
    auth: authHi,
    citizen: citizenHi,
    issue: issueHi,
    worker: workerHi,
    components: componentsHi,
  },
};

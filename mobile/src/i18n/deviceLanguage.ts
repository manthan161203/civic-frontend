import { DEFAULT_LANGUAGE, isAppLanguage, type AppLanguage } from '@civic/domain';

/**
 * The phone's or browser's own language when it is one the app speaks (`gu-IN` gives `gu`),
 * otherwise English. Read through Intl, which Hermes and every browser have, so no extra
 * package is needed.
 */
export function detectDeviceLanguage(): AppLanguage {
  try {
    const deviceLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    const languageCode = deviceLocale.split('-')[0]?.toLowerCase();
    return isAppLanguage(languageCode) ? languageCode : DEFAULT_LANGUAGE;
  } catch {
    // An engine without Intl locale data: English, the language every key has.
    return DEFAULT_LANGUAGE;
  }
}

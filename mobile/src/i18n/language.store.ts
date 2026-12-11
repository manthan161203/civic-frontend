/**
 * The language the app speaks, in a small zustand store like the others in src/store.
 *
 * Where it comes from, first match wins:
 *  1. the signed-in user's `language`, set by app/_layout.jsx whenever the profile loads or
 *     changes (setup and edit profile set it as soon as a language is chosen);
 *  2. signed out, the last language chosen on this device, kept in AsyncStorage;
 *  3. the device's own language, when it is English, Gujarati or Hindi;
 *  4. English.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { DEFAULT_LANGUAGE, isAppLanguage, type AppLanguage } from '@civic/domain';

import { logger } from '../utils/logger';
import { detectDeviceLanguage } from './deviceLanguage';

const STORED_LANGUAGE_KEY = 'app_language';

interface LanguageState {
  language: AppLanguage;
  /** True once the stored or device language has been read, or a language has been set. */
  isRestored: boolean;
  /** Switch the app to a language and remember it on this device; anything else is ignored. */
  setLanguage: (language: string | null | undefined) => void;
  /** Read the remembered language at start-up (app/_layout.jsx waits for it behind the splash). */
  restoreLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: DEFAULT_LANGUAGE,
  isRestored: false,

  setLanguage: (language) => {
    if (!isAppLanguage(language)) return;
    // A language set before the stored one was read (the profile came first) must not be
    // overwritten by it, so setting one also counts as restored.
    set({ language, isRestored: true });
    AsyncStorage.setItem(STORED_LANGUAGE_KEY, language).catch((storageError) => {
      logger.warn('LanguageStore', 'Could not remember the chosen language', storageError);
    });
  },

  restoreLanguage: async () => {
    let storedLanguage: string | null = null;
    try {
      storedLanguage = await AsyncStorage.getItem(STORED_LANGUAGE_KEY);
    } catch (storageError) {
      logger.warn('LanguageStore', 'Could not read the remembered language', storageError);
    }
    if (get().isRestored) return;
    set({
      language: isAppLanguage(storedLanguage) ? storedLanguage : detectDeviceLanguage(),
      isRestored: true,
    });
  },
}));

/**
 * The status bar's text colour while a screen is focused. The app is dark text on light
 * (app/_layout.jsx); a screen that starts with the brand gradient or a photo asks for light text
 * and gives it back when it loses focus. Tab screens stay mounted, so a `<StatusBar>` element
 * alone would leave the last-mounted screen's choice in place.
 */

import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

export function useStatusBarStyle(style: 'light' | 'dark') {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(style);
      return () => setStatusBarStyle('dark');
    }, [style]),
  );
}

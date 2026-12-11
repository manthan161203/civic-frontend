/**
 * The citizen and worker screens on a wide web window: a centred column instead of rows
 * stretched across the screen (B40). Everything that floats (the tab bar with its raised Report
 * button, SOS, toasts drawn by a screen) is positioned inside its screen, so it stays in the
 * column too. On a phone, and on a narrow window, this is a plain full-size view.
 */

import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { mobileWebColumn } from '@civic/ui-tokens';

import { useTheme } from '../../theme';

export default function WebColumn({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isWideWeb = Platform.OS === 'web' && width > mobileWebColumn.breakpoint;
  if (!isWideWeb) return <View style={styles.fill}>{children}</View>;
  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.divider }]}>
      <View
        style={[
          styles.fill,
          styles.column,
          { backgroundColor: theme.colors.canvas, borderColor: theme.colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: {
    width: '100%',
    maxWidth: mobileWebColumn.maxWidth,
    alignSelf: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    // The column clips what a screen draws past its edges, so nothing spills over the margins.
    overflow: 'hidden',
  },
});

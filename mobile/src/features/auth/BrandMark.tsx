/**
 * The Civic Seva mark on the brand gradient: a translucent tile holding the white pin with its
 * check (the shapes of mobile/website/assets/logo.svg), and the wordmark beside it.
 */

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme, withAlpha } from '../../theme';

const TILE_SIZE = 44;
const PIN_SIZE = 26;
const TILE_FILL_ALPHA = 0.16;
const TILE_EDGE_ALPHA = 0.3;

// The logo's pin and check, from its 64-unit grid; the view box frames just the pin.
const PIN_PATH = 'M32 9c-8.6 0-15.5 6.7-15.5 15.1C16.5 35 32 51 32 51s15.5-16 15.5-26.9C47.5 15.7 40.6 9 32 9z';
const CHECK_PATH = 'M25.2 24.6l4.7 4.6 8.9-9.3';

export default function BrandMark() {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Civic Seva">
      <View
        style={[
          styles.tile,
          {
            borderRadius: theme.radius.sm,
            backgroundColor: withAlpha(colors['on-primary'], TILE_FILL_ALPHA),
            borderColor: withAlpha(colors['on-primary'], TILE_EDGE_ALPHA),
          },
        ]}
      >
        <Svg width={PIN_SIZE} height={PIN_SIZE} viewBox="14 8 36 44">
          <Path d={PIN_PATH} fill={colors['on-primary']} />
          <Path
            d={CHECK_PATH}
            fill="none"
            stroke={colors.primary}
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <Text style={[theme.type.title, theme.fonts.extrabold, styles.wordmark, { color: colors['on-primary'] }]}>
        Civic Seva
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  wordmark: { letterSpacing: -0.4 },
});

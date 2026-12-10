/**
 * An icon on a soft, rounded square in one tone: the leading visual of a list row, a quick
 * action, a stat. The tone names a meaning (primary, success, saffron...), never a decoration.
 */

import { StyleSheet, View } from 'react-native';
import type { Tone } from '@civic/ui-tokens';

import { useTheme } from '../../theme';
import Icon, { type IconName } from './Icon';

export type TileTone = Tone | 'saffron';

interface IconTileProps {
  icon: IconName;
  tone?: TileTone;
  /** The square's side; the icon is a little under half of it. */
  size?: number;
}

export default function IconTile({ icon, tone = 'primary', size = 40 }: IconTileProps) {
  const theme = useTheme();
  const background = theme.colors[`${tone}-soft`];
  const ink = tone === 'saffron' ? theme.colors['saffron-strong'] : theme.colors[tone];
  return (
    <View
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: background }]}
    >
      <Icon name={icon} size={Math.round(size * 0.48)} color={ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});

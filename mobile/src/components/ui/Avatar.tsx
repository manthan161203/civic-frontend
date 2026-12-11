/**
 * A person: their photo, or their initials on a gradient tile (docs/DESIGN-SYSTEM.md, section
 * 5). The brand gradient is the default; saffron marks the signed-in citizen on their profile.
 * Rounded squares, as in the mockups, not circles.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useT } from '../../i18n';
import { useTheme } from '../../theme';
import AppImage from '../AppImage';

const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

/** Up to two initials from a name: "Asha Patel" is "AP", "asha" is "A". */
export function buildInitials(name?: string | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

interface AvatarProps {
  name?: string | null;
  photoUrl?: string | null;
  size?: number;
  tone?: 'brand' | 'saffron' | 'neutral';
  /** A white ring, for an avatar that overlaps a header. */
  hasRing?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Avatar({ name, photoUrl, size = 44, tone = 'brand', hasRing = false, style }: AvatarProps) {
  const theme = useTheme();
  const t = useT();
  const radius = Math.round(size * 0.33);
  const ring = hasRing ? { borderWidth: 4, borderColor: theme.colors.surface } : null;
  const box = [styles.box, { width: size, height: size, borderRadius: radius }, ring, style];
  const ink = tone === 'saffron' ? theme.colors['on-saffron'] : tone === 'neutral' ? theme.colors.ink : theme.colors['on-primary'];
  const label = name ? `${name}` : t('components.avatar.noName');

  if (photoUrl) {
    return (
      <View style={box} accessible accessibilityRole="image" accessibilityLabel={label}>
        <AppImage source={{ uri: photoUrl }} style={StyleSheet.absoluteFill} />
      </View>
    );
  }

  const text = (
    <Text style={[theme.fonts.extrabold, { color: ink, fontSize: Math.round(size * 0.34) }]}>{buildInitials(name)}</Text>
  );
  if (tone === 'neutral') {
    return (
      <View style={[box, { backgroundColor: theme.colors['neutral-soft'] }]} accessible accessibilityLabel={label}>
        {text}
      </View>
    );
  }
  return (
    <View style={box} accessible accessibilityLabel={label}>
      <LinearGradient
        colors={tone === 'saffron' ? theme.saffronGradient : [theme.brandGradient[0], theme.brandGradient[1]]}
        start={GRADIENT_START}
        end={GRADIENT_END}
        style={StyleSheet.absoluteFill}
      />
      {text}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});

/**
 * One figure and what it counts ("11 Reports", "96% On time"), in tabular figures. Renders
 * nothing when the value is missing: a block without real data is hidden, never filled with a
 * made-up number (docs/DESIGN-SYSTEM.md, section 1).
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../theme';
import Icon, { type IconName } from './Icon';

type StatTone = 'ink' | 'primary' | 'success' | 'warning' | 'danger' | 'saffron';

interface StatCardProps {
  value: number | string | null | undefined;
  label: string;
  tone?: StatTone;
  icon?: IconName;
  /** A line under the label: a trend, a comparison. */
  hint?: string | null;
  style?: StyleProp<ViewStyle>;
}

export default function StatCard({ value, label, tone = 'ink', icon, hint, style }: StatCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  if (value === null || value === undefined || value === '') return null;
  const valueColor = tone === 'ink' ? colors.ink : tone === 'saffron' ? colors['saffron-strong'] : colors[tone];
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.md + 2 },
        style,
      ]}
      accessible
      accessibilityLabel={`${value} ${label}${hint ? `, ${hint}` : ''}`}
    >
      {icon ? <Icon name={icon} size={18} color={valueColor} /> : null}
      <Text style={[theme.type.title, theme.fonts.extrabold, styles.value, { color: valueColor }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={2}>
        {label}
      </Text>
      {hint ? (
        <Text style={[theme.type.caption, { color: colors['ink-muted'] }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, padding: 12, gap: 2, borderWidth: StyleSheet.hairlineWidth },
  value: { fontVariant: ['tabular-nums'] },
});

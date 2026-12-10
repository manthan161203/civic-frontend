/**
 * "Nothing here": one sentence on why it is empty and, where there is one, the action that fills
 * it (docs/DESIGN-SYSTEM.md, section 5). Deliberately a different component from ErrorState, so a
 * screen cannot present a failure as an empty result.
 */

import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../theme';
import Button from './Button';
import { isIconName, type IconName } from './Icon';
import IconTile from './IconTile';

interface EmptyStateProps {
  /** A Lucide name from ui/Icon; anything else shows the inbox. */
  icon?: IconName | string;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
  /** Less vertical room, for an empty section inside a screen. */
  isCompact?: boolean;
}

export default function EmptyState({ icon = 'inbox', title, message, action, isCompact = false }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, isCompact && styles.compact]}>
      <IconTile icon={isIconName(icon) ? icon : 'inbox'} tone="primary" size={isCompact ? 52 : 64} />
      <Text style={[theme.type.heading, theme.fonts.bold, styles.centred, { color: theme.colors.ink }]}>{title}</Text>
      {message ? (
        <Text style={[theme.type.body, styles.centred, styles.message, { color: theme.colors['ink-muted'] }]}>
          {message}
        </Text>
      ) : null}
      {action ? (
        <Button onPress={action.onPress} style={styles.action}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 48, gap: 10 },
  compact: { flex: 0, paddingVertical: 24 },
  centred: { textAlign: 'center' },
  message: { maxWidth: 300 },
  action: { marginTop: 8 },
});

/**
 * A labelled text field (Civic Clear): the label above, an optional hint under it, the error
 * under the field and announced, an optional prefix such as "+91", and a show/hide control
 * for passwords. 48 dp tall.
 */

import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { useTheme } from '../../theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  error?: string | null;
  /** Shown before the text, inside the field ("+91"). */
  prefix?: ReactNode;
  /** A password field with a show/hide control. */
  isSecret?: boolean;
  ref?: Ref<TextInputInstance>;
}

export default function TextField({ label, hint, error, prefix, isSecret = false, ref, ...inputProps }: TextFieldProps) {
  const theme = useTheme();
  const [isRevealed, setIsRevealed] = useState(false);
  const borderColor = error ? theme.colors.danger : theme.colors['border-strong'];

  return (
    <View style={styles.wrap}>
      <Text style={[theme.type.label, { color: theme.colors.ink }]}>{label}</Text>
      {hint ? <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{hint}</Text> : null}
      <View
        style={[
          styles.field,
          {
            borderColor,
            borderWidth: error ? 1.5 : 1,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.surface,
          },
        ]}
      >
        {prefix ? (
          <View style={[styles.prefix, { borderRightColor: theme.colors.border }]}>
            {typeof prefix === 'string' ? (
              <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>{prefix}</Text>
            ) : (
              prefix
            )}
          </View>
        ) : null}
        <TextInput
          ref={ref}
          style={[theme.type.body, styles.input, { color: theme.colors.ink }]}
          placeholderTextColor={theme.colors['ink-subtle']}
          accessibilityLabel={label}
          accessibilityHint={hint}
          secureTextEntry={isSecret && !isRevealed}
          {...inputProps}
        />
        {isSecret ? (
          <Pressable
            onPress={() => setIsRevealed((current) => !current)}
            style={styles.reveal}
            accessibilityRole="button"
            accessibilityLabel={isRevealed ? 'Hide password' : 'Show password'}
          >
            <Ionicons name={isRevealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.colors['ink-muted']} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={[theme.type.caption, { color: theme.colors.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  prefix: { paddingHorizontal: 12, alignSelf: 'stretch', justifyContent: 'center', borderRightWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 10 },
  reveal: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});

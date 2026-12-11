/**
 * A labelled text field (Civic Seva 2.0): the label above, an optional hint under it, the error
 * under the field and announced, an optional prefix such as "+91", and a show/hide control
 * for passwords. 54 dp tall, on the soft canvas fill with a hairline border.
 */

import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useT } from '../../i18n';
import { useTheme } from '../../theme';
import Icon from './Icon';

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
  const t = useT();
  const [isRevealed, setIsRevealed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const borderColor = error ? theme.colors.danger : isFocused ? theme.colors.primary : theme.colors.border;

  return (
    <View style={styles.wrap}>
      <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>{label}</Text>
      {hint ? <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{hint}</Text> : null}
      <View
        style={[
          styles.field,
          {
            borderColor,
            borderWidth: error || isFocused ? 1.5 : 1,
            borderRadius: theme.radius.md,
            backgroundColor: isFocused ? theme.colors.surface : theme.colors['surface-alt'],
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
          style={[theme.type.body, theme.fonts.medium, styles.input, { color: theme.colors.ink }]}
          placeholderTextColor={theme.colors['ink-subtle']}
          accessibilityLabel={label}
          accessibilityHint={hint}
          secureTextEntry={isSecret && !isRevealed}
          {...inputProps}
          onFocus={(event) => {
            setIsFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            inputProps.onBlur?.(event);
          }}
        />
        {isSecret ? (
          <Pressable
            onPress={() => setIsRevealed((current) => !current)}
            style={styles.reveal}
            accessibilityRole="button"
            accessibilityLabel={isRevealed ? t('components.textField.hidePassword') : t('components.textField.showPassword')}
          >
            <Icon name={isRevealed ? 'eye-off' : 'eye'} size={20} color={theme.colors['ink-muted']} />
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
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  prefix: { paddingHorizontal: 12, alignSelf: 'stretch', justifyContent: 'center', borderRightWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  reveal: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});

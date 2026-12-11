/**
 * A six-digit one-time code as six boxes (UX4G). Typing moves to the next box, Backspace to
 * the previous one, and pasting or autofilling the whole code fills every box
 * (`autoComplete="one-time-code"`, WCAG 3.3.8: no retyping a code the phone already has).
 */

import { useEffect, useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputKeyPressEvent } from 'react-native';

import { useT } from '../../i18n';
import { useTheme } from '../../theme';

export const OTP_LENGTH = 6;

interface OtpInputProps {
  digits: string[];
  onChange: (digits: string[]) => void;
  /** Called once all six boxes hold a digit. */
  onComplete: (code: string) => void;
  hasError?: boolean;
  isDisabled?: boolean;
}

export function emptyOtp(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => '');
}

export default function OtpInput({ digits, onChange, onComplete, hasError = false, isDisabled = false }: OtpInputProps) {
  const theme = useTheme();
  const t = useT();
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const isEmpty = digits.every((digit) => digit === '');

  // Cleared after a wrong code: the next try starts at the first box, not the last.
  useEffect(() => {
    if (isEmpty && !isDisabled) inputs.current[0]?.focus();
  }, [isEmpty, isDisabled]);

  const fill = (index: number, text: string) => {
    const typed = text.replace(/\D/g, '');
    const next = [...digits];
    if (typed.length > 1) {
      // A pasted or autofilled code: spread it over the boxes from this one on.
      typed
        .slice(0, OTP_LENGTH - index)
        .split('')
        .forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      inputs.current[Math.min(index + typed.length, OTP_LENGTH - 1)]?.focus();
    } else {
      next[index] = typed;
      if (typed && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
    }
    onChange(next);
    if (next.every((digit) => digit !== '')) onComplete(next.join(''));
  };

  const onKeyPress = (event: TextInputKeyPressEvent, index: number) => {
    if (event.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
  };

  return (
    <View style={styles.row} accessibilityLabel={t('components.otpInput.groupLabel', { digits: OTP_LENGTH })}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          ref={(input) => {
            inputs.current[index] = input;
          }}
          style={[
            theme.type.title,
            theme.fonts.extrabold,
            styles.box,
            {
              color: theme.colors.ink,
              borderRadius: theme.radius.md,
              borderColor: hasError ? theme.colors.danger : digit ? theme.colors.primary : theme.colors.border,
              backgroundColor: digit ? theme.colors['primary-soft'] : theme.colors['surface-alt'],
            },
          ]}
          value={digit}
          onChangeText={(text) => fill(index, text)}
          onKeyPress={(event) => onKeyPress(event, index)}
          keyboardType="number-pad"
          // The first box takes a whole pasted or autofilled code; the rest one digit each.
          maxLength={index === 0 ? OTP_LENGTH : 1}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          textContentType={index === 0 ? 'oneTimeCode' : 'none'}
          autoFocus={index === 0}
          editable={!isDisabled}
          selectTextOnFocus
          accessibilityLabel={t('components.otpInput.digitLabel', { position: index + 1, total: OTP_LENGTH })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  box: { width: 48, height: 56, borderWidth: 1.5, textAlign: 'center' },
});

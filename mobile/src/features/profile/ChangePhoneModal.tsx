/**
 * Change the phone number by proving the new one: a code goes to it, and the
 * number switches only when that code comes back. The server ends every
 * session afterwards, so the caller signs the user out.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ApiError, getErrorMessage } from '@civic/api-client';

import TextField from '../../components/ui/TextField';
import { notify, notifyError } from '../../lib/notify';
import { useTheme } from '../../theme';
import { profileApi } from './profile.api';
import ProfileSheet from './ProfileSheet';
import { toE164IndianPhone } from '@civic/domain';

// Shown before the input; the number itself is built by toE164IndianPhone.
const INDIA_PREFIX = '+91';
const PHONE_DIGITS = 10;
const CODE_DIGITS = 6;
/** `errors[].code` when the server cannot change numbers at all (codes go by email only). */
const PHONE_CHANGE_UNAVAILABLE = 'phone_change_unavailable';

/** The envelope's `errors[].code`, read from the response the `ApiError` wraps. */
function findErrorCode(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === 'string') return direct;
  const body = (error.cause as { response?: { data?: { errors?: unknown } } } | undefined)?.response?.data;
  const entries = Array.isArray(body?.errors) ? body.errors : [];
  const coded = entries.find((entry): entry is { code: string } => typeof entry?.code === 'string');
  return coded?.code ?? null;
}

interface ChangePhoneModalProps {
  currentPhone: string | null | undefined;
  isVisible: boolean;
  onClose: () => void;
  /** The number changed and every session ended. */
  onChanged: () => void;
}

export default function ChangePhoneModal({ currentPhone, isVisible, onClose, onChanged }: ChangePhoneModalProps) {
  const theme = useTheme();
  const { colors } = theme;
  const [digits, setDigits] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [unavailableMessage, setUnavailableMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isVisible) return;
    setDigits('');
    setCode('');
    setSentTo(null);
    setDevelopmentCode(null);
    setUnavailableMessage(null);
  }, [isVisible]);

  const sendCode = async () => {
    const newPhone = toE164IndianPhone(digits);
    if (!newPhone) {
      notify.error(`Enter the ${PHONE_DIGITS}-digit mobile number.`);
      return;
    }
    if (newPhone === currentPhone) {
      notify.error('That is already your number.');
      return;
    }
    setIsBusy(true);
    try {
      const sent = await profileApi.sendPhoneChangeCode(newPhone);
      setSentTo(newPhone);
      setDevelopmentCode(sent.dev_otp ?? null);
      notify.success('Code sent to your new number.');
    } catch (error) {
      // Not a hiccup to retry: the server says why, and that stays on the sheet.
      if (findErrorCode(error) === PHONE_CHANGE_UNAVAILABLE) {
        setUnavailableMessage(getErrorMessage(error));
      } else {
        notifyError(error, 'Could not send the code. Try again.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!sentTo) return;
    if (code.length !== CODE_DIGITS) {
      notify.error(`Enter the ${CODE_DIGITS}-digit code.`);
      return;
    }
    setIsBusy(true);
    try {
      await profileApi.changeMyPhone(sentTo, code);
      notify.success('Number changed. Sign in again with your new number.', 6000);
      onClose();
      onChanged();
    } catch (error) {
      notifyError(error, 'That code was not right. Try again.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <ProfileSheet
      title="Change Phone Number"
      isVisible={isVisible}
      isSaving={isBusy}
      saveLabel={sentTo ? 'Verify and Change' : 'Send Code'}
      onClose={onClose}
      onSave={sentTo ? verifyCode : sendCode}
    >
      <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>Current number: {currentPhone || 'none'}</Text>

      {unavailableMessage ? (
        <Text
          style={[
            theme.type.body,
            styles.unavailable,
            { color: colors['warning-strong'], backgroundColor: colors['warning-soft'], borderRadius: theme.radius.md },
          ]}
          accessibilityRole="alert"
        >
          {unavailableMessage}
        </Text>
      ) : null}

      <TextField
        label="New mobile number"
        prefix={INDIA_PREFIX}
        value={digits}
        onChangeText={(text) => setDigits(text.replace(/\D/g, '').slice(0, PHONE_DIGITS))}
        placeholder="10-digit number"
        keyboardType="phone-pad"
        editable={!sentTo}
      />

      {sentTo && (
        <View style={styles.group}>
          {developmentCode && (
            <Text
              style={[
                theme.type.caption,
                styles.developmentCode,
                { color: colors['warning-strong'], backgroundColor: colors['warning-soft'], borderRadius: theme.radius.xs },
              ]}
            >
              [DEV] code: {developmentCode}
            </Text>
          )}
          <TextField
            label={`Code sent to ${sentTo}`}
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, CODE_DIGITS))}
            placeholder="6-digit code"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            accessibilityLabel="Code"
          />
        </View>
      )}

      <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>
        Changing your number signs you out on every device. Sign in again with the new number.
      </Text>
    </ProfileSheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  developmentCode: { padding: 6, alignSelf: 'flex-start' },
  unavailable: { padding: 12 },
});

/**
 * Change the phone number by proving the new one: a code goes to it, and the
 * number switches only when that code comes back. The server ends every
 * session afterwards, so the caller signs the user out.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getErrorMessage, toApiError } from '@civic/api-client';

import TextField from '../../components/ui/TextField';
import { notify, notifyError } from '../../lib/notify';
import { useT } from '@/i18n';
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

interface ChangePhoneModalProps {
  currentPhone: string | null | undefined;
  isVisible: boolean;
  onClose: () => void;
  /** The number changed and every session ended. */
  onChanged: () => void;
}

export default function ChangePhoneModal({ currentPhone, isVisible, onClose, onChanged }: ChangePhoneModalProps) {
  const theme = useTheme();
  const t = useT();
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
      notify.error(t('citizen.changePhone.phoneInvalid', { digits: PHONE_DIGITS }));
      return;
    }
    if (newPhone === currentPhone) {
      notify.error(t('citizen.changePhone.sameNumber'));
      return;
    }
    setIsBusy(true);
    try {
      const sent = await profileApi.sendPhoneChangeCode(newPhone);
      setSentTo(newPhone);
      setDevelopmentCode(sent.dev_otp ?? null);
      notify.success(t('citizen.changePhone.codeSent'));
    } catch (error) {
      // Not a hiccup to retry: the server says why, and that stays on the sheet.
      if (toApiError(error).code === PHONE_CHANGE_UNAVAILABLE) {
        setUnavailableMessage(getErrorMessage(error));
      } else {
        notifyError(error, t('citizen.changePhone.sendFailed'));
      }
    } finally {
      setIsBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!sentTo) return;
    if (code.length !== CODE_DIGITS) {
      notify.error(t('citizen.changePhone.codeInvalid', { digits: CODE_DIGITS }));
      return;
    }
    setIsBusy(true);
    try {
      await profileApi.changeMyPhone(sentTo, code);
      notify.success(t('citizen.changePhone.changed'), 6000);
      onClose();
      onChanged();
    } catch (error) {
      notifyError(error, t('citizen.changePhone.wrongCode'));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <ProfileSheet
      title={t('citizen.changePhone.title')}
      isVisible={isVisible}
      isSaving={isBusy}
      saveLabel={sentTo ? t('citizen.changePhone.verify') : t('citizen.changePhone.sendCode')}
      onClose={onClose}
      onSave={sentTo ? verifyCode : sendCode}
    >
      <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>
        {t('citizen.changePhone.currentNumber', { phone: currentPhone || t('citizen.changePhone.noCurrentNumber') })}
      </Text>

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
        label={t('citizen.changePhone.newNumberLabel')}
        prefix={INDIA_PREFIX}
        value={digits}
        onChangeText={(text) => setDigits(text.replace(/\D/g, '').slice(0, PHONE_DIGITS))}
        placeholder={t('citizen.changePhone.newNumberPlaceholder', { digits: PHONE_DIGITS })}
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
              {t('citizen.changePhone.developmentCode', { code: developmentCode })}
            </Text>
          )}
          <TextField
            label={t('citizen.changePhone.codeLabel', { phone: sentTo })}
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, CODE_DIGITS))}
            placeholder={t('citizen.changePhone.codePlaceholder', { digits: CODE_DIGITS })}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            accessibilityLabel={t('citizen.changePhone.codeFieldLabel')}
          />
        </View>
      )}

      <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>
        {t('citizen.changePhone.signOutNotice')}
      </Text>
    </ProfileSheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  developmentCode: { padding: 6, alignSelf: 'flex-start' },
  unavailable: { padding: 12 },
});

/**
 * Change the phone number by proving the new one: a code goes to it, and the
 * number switches only when that code comes back. The server ends every
 * session afterwards, so the caller signs the user out.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { notify, notifyError } from '../../lib/notify';
import { profileApi } from './profile.api';
import ProfileSheet, { fieldStyles } from './ProfileSheet';
import { toE164IndianPhone } from '@civic/domain';

// Shown before the input; the number itself is built by toE164IndianPhone.
const INDIA_PREFIX = '+91';
const PHONE_DIGITS = 10;
const CODE_DIGITS = 6;

interface ChangePhoneModalProps {
  currentPhone: string | null | undefined;
  isVisible: boolean;
  onClose: () => void;
  /** The number changed and every session ended. */
  onChanged: () => void;
}

export default function ChangePhoneModal({ currentPhone, isVisible, onClose, onChanged }: ChangePhoneModalProps) {
  const [digits, setDigits] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!isVisible) return;
    setDigits('');
    setCode('');
    setSentTo(null);
    setDevelopmentCode(null);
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
      notifyError(error, 'Could not send the code. Try again.');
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
      <Text style={styles.current}>Current number: {currentPhone || 'none'}</Text>

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>New mobile number</Text>
        <View style={styles.phoneRow}>
          <Text style={styles.prefix}>{INDIA_PREFIX}</Text>
          <TextInput
            style={[fieldStyles.input, styles.phoneInput]}
            value={digits}
            onChangeText={(text) => setDigits(text.replace(/\D/g, '').slice(0, PHONE_DIGITS))}
            placeholder="10-digit number"
            keyboardType="phone-pad"
            editable={!sentTo}
            accessibilityLabel="New mobile number"
          />
        </View>
      </View>

      {sentTo && (
        <View style={fieldStyles.group}>
          <Text style={fieldStyles.label}>Code sent to {sentTo}</Text>
          {developmentCode && <Text style={styles.developmentCode}>[DEV] code: {developmentCode}</Text>}
          <TextInput
            style={fieldStyles.input}
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, CODE_DIGITS))}
            placeholder="6-digit code"
            keyboardType="number-pad"
            accessibilityLabel="Code"
          />
        </View>
      )}

      <Text style={styles.note}>
        Changing your number signs you out on every device. Sign in again with the new number.
      </Text>
    </ProfileSheet>
  );
}

const styles = StyleSheet.create({
  current: { fontSize: 13, color: '#6b7280', marginBottom: 14 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prefix: { fontSize: 15, color: '#374151', fontWeight: '600' },
  phoneInput: { flex: 1 },
  developmentCode: {
    fontSize: 12,
    color: '#92400e',
    backgroundColor: '#fef3c7',
    padding: 6,
    borderRadius: 6,
    marginBottom: 8,
  },
  note: { fontSize: 12, color: '#6b7280', marginBottom: 16 },
});

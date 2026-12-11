/**
 * The SOS button: after a confirmation, report an urgent hazard at the
 * citizen's position (or their home location when the phone's is off).
 *
 * The confirmation stays a blocking dialog on purpose: this is irreversible
 * and it alerts strangers.
 */

import { useState } from 'react';
import * as Location from 'expo-location';
import type { UserResponse } from '@civic/api-types';

import { haptics } from '../../../lib/haptics';
import { confirm, notify, notifyError } from '../../../lib/notify';
import { logger } from '../../../utils/logger';
import { issuesApi } from '../issues.api';

const SOS_DESCRIPTION = 'EMERGENCY SOS — Citizen reported an immediate hazard at this location.';

export function useSosReport(user: UserResponse | null, onSent: () => void) {
  const [isSending, setIsSending] = useState(false);

  const findPosition = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    }
    return { latitude: user?.latitude ?? 0, longitude: user?.longitude ?? 0 };
  };

  const send = async () => {
    setIsSending(true);
    try {
      haptics.warning();
      const { latitude, longitude } = await findPosition();
      const created = await issuesApi.report({
        issue_type: 'other',
        // The server makes every SOS urgent and escalated whatever is sent.
        priority: 'urgent',
        description: SOS_DESCRIPTION,
        latitude,
        longitude,
        address: user?.ward || 'Unknown',
        severity: null,
        is_sos: true,
        confirmed_not_duplicate: false,
      });
      logger.info('SOS', `SOS issue created: ${created.id}`);
      haptics.success();
      notify.success('Emergency reported. Nearby citizens and admins have been alerted.', 5000);
      onSent();
    } catch (error) {
      logger.error('SOS', 'Failed to send SOS', error);
      haptics.error();
      notifyError(error, 'Could not send the SOS.');
    } finally {
      setIsSending(false);
    }
  };

  const confirmAndSend = async () => {
    const isConfirmed = await confirm({
      title: 'Send emergency SOS?',
      message: 'This reports an immediate hazard at your current location and alerts nearby citizens and every admin.',
      confirmLabel: 'Send SOS',
      destructive: true,
    });
    if (isConfirmed) send();
  };

  return { isSending, confirmAndSend };
}

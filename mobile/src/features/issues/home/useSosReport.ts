/**
 * The SOS button: after a confirmation, report an urgent hazard at the
 * citizen's position, or at their saved home point when the phone cannot give
 * one (device Location off, permission refused, no fix in time).
 *
 * Every path ends in something the citizen sees: the confirmation says where
 * the SOS will come from, and a failure says what to do. With neither a device
 * position nor a home point nothing is sent: an SOS at 0,0 helps no one.
 *
 * Device Location is checked with `hasServicesEnabledAsync` before asking for a
 * position, because asking with Location off makes Android show its "turn on
 * location" prompt and then throw. The permission is asked for at most once
 * per SOS.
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
const POSITION_TIMEOUT_MS = 15000;
const MESSAGE_DURATION_MS = 6000;
const NO_POSITION_MESSAGE = 'Turn on Location or set your home location in Profile to send an SOS.';

interface Point {
  latitude: number;
  longitude: number;
}

type PositionSource = 'device' | 'home';

/** The saved home point, when there is a real one (never 0,0). */
export function findHomePoint(user: UserResponse | null): Point | null {
  const latitude = user?.latitude;
  const longitude = user?.longitude;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Location timed out')), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Whether the phone may give a position: Location is on and the permission is granted or can still be asked. */
async function canUseDeviceLocation(): Promise<boolean> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) return false;
    const permission = await Location.getForegroundPermissionsAsync();
    return permission.granted || permission.canAskAgain;
  } catch (error) {
    logger.warn('SOS', 'Could not check device location', error);
    return false;
  }
}

/** The phone's position, or null when it cannot give one. Never throws. */
async function findDevicePosition(): Promise<Point | null> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) return null;
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return null;
    const position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      POSITION_TIMEOUT_MS,
    );
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch (error) {
    logger.warn('SOS', 'Device location unavailable', error);
    return null;
  }
}

export function useSosReport(user: UserResponse | null, onSent: () => void) {
  const [isSending, setIsSending] = useState(false);

  const report = async (point: Point, source: PositionSource) => {
    const created = await issuesApi.report({
      issue_type: 'other',
      // The server makes every SOS urgent and escalated whatever is sent.
      priority: 'urgent',
      description: SOS_DESCRIPTION,
      latitude: point.latitude,
      longitude: point.longitude,
      address: user?.ward || 'Unknown',
      severity: null,
      is_sos: true,
      confirmed_not_duplicate: false,
    });
    logger.info('SOS', `SOS issue created: ${created.id}`);
    haptics.success();
    notify.success(
      source === 'home'
        ? 'Emergency reported, sent from your home location. Nearby citizens and admins have been alerted.'
        : 'Emergency reported. Nearby citizens and admins have been alerted.',
      MESSAGE_DURATION_MS,
    );
    onSent();
  };

  const send = async (isDeviceExpected: boolean) => {
    setIsSending(true);
    try {
      haptics.warning();
      const devicePoint = isDeviceExpected ? await findDevicePosition() : null;
      const homePoint = findHomePoint(user);
      if (devicePoint) {
        await report(devicePoint, 'device');
      } else if (homePoint) {
        await report(homePoint, 'home');
      } else {
        haptics.error();
        notify.error(NO_POSITION_MESSAGE, MESSAGE_DURATION_MS);
      }
    } catch (error) {
      logger.error('SOS', 'Failed to send SOS', error);
      haptics.error();
      notifyError(error, 'Could not send the SOS. Try again, or call the emergency services.');
    } finally {
      setIsSending(false);
    }
  };

  const confirmAndSend = async () => {
    const isDeviceExpected = await canUseDeviceLocation();
    const hasHome = findHomePoint(user) !== null;
    if (!isDeviceExpected && !hasHome) {
      haptics.error();
      notify.error(NO_POSITION_MESSAGE, MESSAGE_DURATION_MS);
      return;
    }
    const isConfirmed = await confirm({
      title: 'Send emergency SOS?',
      message: isDeviceExpected
        ? 'This reports an immediate hazard at your current location and alerts nearby citizens and every admin.'
        : "Your phone's location is off, so this is sent from your home location. It reports an immediate hazard there and alerts nearby citizens and every admin.",
      confirmLabel: 'Send SOS',
      destructive: true,
    });
    if (isConfirmed) await send(isDeviceExpected);
  };

  return { isSending, confirmAndSend };
}

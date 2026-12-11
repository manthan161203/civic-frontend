/**
 * The on-duty worker's position, sent to the backend so tasks can be routed by distance.
 *
 * The old code asked for the location permission every 30 seconds and on every return to the
 * foreground. Android's permission window itself sends the app to the background and back, so
 * the request re-ran at once: the window opened about twice a second, the screen reader could
 * not settle, and with the phone's location off the "turn on location" dialog came back after
 * every "No, thanks" (B59). Now:
 *
 * - the permission is asked for at most once per app session (`mayAsk`), from the worker layout,
 *   never from the timer or the foreground handler, which only check it;
 * - the phone's location setting is checked first (`hasServicesEnabledAsync`), and the position
 *   is read with `mayShowUserSettingsDialog: false`, so nothing in a loop opens a system dialog;
 * - when the permission is denied or location is off, sending stops quietly and Today shows a
 *   calm notice (`WorkerLocationNotice`), whose button is the only thing that asks again.
 */

import * as Location from 'expo-location';
import { create } from 'zustand';

import { logger } from '../../utils/logger';
import { workersApi } from './workers.api';

export type LocationSharingStatus =
  /** Not tried yet, or off duty. */
  | 'idle'
  | 'sharing'
  /** The app may not read the location. `canAskAgain` says whether a request can show a prompt. */
  | 'permissionDenied'
  /** The phone's own location setting is off. */
  | 'servicesOff'
  /** The position could not be read (no fix indoors, a platform error). */
  | 'unavailable';

interface WorkerLocationState {
  status: LocationSharingStatus;
  canAskAgain: boolean;
  isNoticeDismissed: boolean;
  dismissNotice: () => void;
}

export const useWorkerLocationStore = create<WorkerLocationState>((set) => ({
  status: 'idle',
  canAskAgain: true,
  isNoticeDismissed: false,
  dismissNotice: () => set({ isNoticeDismissed: true }),
}));

function setStatus(status: LocationSharingStatus, canAskAgain?: boolean) {
  const current = useWorkerLocationStore.getState();
  if (current.status === status && (canAskAgain === undefined || current.canAskAgain === canAskAgain)) return;
  useWorkerLocationStore.setState({
    status,
    ...(canAskAgain === undefined ? {} : { canAskAgain }),
    // A new problem deserves to be seen again, even if the last one was dismissed.
    ...(status !== current.status ? { isNoticeDismissed: false } : {}),
  });
}

/** Set once the permission has been requested in this app session. */
let hasRequestedThisSession = false;
let isSending = false;

interface ShareOptions {
  /** May show the system permission prompt, once per app session (the layout's first run). */
  mayAsk?: boolean;
  /**
   * The worker tapped the notice's button: may ask again, and may show Android's "turn on
   * location" dialog. Never set from a timer or an AppState handler.
   */
  isUserInitiated?: boolean;
}

async function hasPermission({ mayAsk = false, isUserInitiated = false }: ShareOptions): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  const mayPrompt = current.canAskAgain && (isUserInitiated || (mayAsk && !hasRequestedThisSession));
  if (!mayPrompt) {
    setStatus('permissionDenied', current.canAskAgain);
    return false;
  }
  hasRequestedThisSession = true;
  const answer = await Location.requestForegroundPermissionsAsync();
  if (!answer.granted) setStatus('permissionDenied', answer.canAskAgain);
  return answer.granted;
}

/** Read the position and send it; safe to call from a timer, it never prompts unless told to. */
export async function shareWorkerLocation(options: ShareOptions = {}): Promise<void> {
  if (isSending) return;
  isSending = true;
  try {
    if (!(await hasPermission(options))) return;
    // Reading the position with location off opens Android's "turn on location" dialog, so
    // only the notice's button may get that far.
    if (!options.isUserInitiated && !(await Location.hasServicesEnabledAsync())) {
      setStatus('servicesOff');
      return;
    }
    let position: Location.LocationObject;
    try {
      position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        mayShowUserSettingsDialog: Boolean(options.isUserInitiated),
      });
    } catch (error) {
      const isServicesOff = !(await Location.hasServicesEnabledAsync().catch(() => true));
      setStatus(isServicesOff ? 'servicesOff' : 'unavailable');
      logger.warn('WorkerLocation', 'Could not read the position', error);
      return;
    }
    setStatus('sharing');
    await workersApi.updateLocation(position.coords.latitude, position.coords.longitude);
  } catch (error) {
    // A failed upload is retried by the next tick; it says nothing about the permission.
    logger.warn('WorkerLocation', 'Could not send the position', error);
  } finally {
    isSending = false;
  }
}

/** Off duty or signed out: nothing is being shared, and no notice is due. */
export function stopSharingWorkerLocation() {
  setStatus('idle');
}

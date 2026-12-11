/**
 * Random UUIDs for request ids, idempotency keys and offline-queue ids.
 *
 * Hermes has no Web Crypto, so on Android and iOS they come from expo-crypto (the platform's
 * secure random source). The web build uses the browser's Web Crypto through the shared
 * client's generator, which also works on a page served over plain http on a LAN address,
 * where `crypto.randomUUID` (and so expo-crypto's web version) does not exist.
 */

import { randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';
import { createRandomIdempotencyKey } from '@civic/api-client';

export const createUuid: () => string = Platform.OS === 'web' ? createRandomIdempotencyKey : randomUUID;

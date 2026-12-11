/**
 * Where the problem is: the point, its address, and the ward it belongs to.
 *
 * The phone's location is tried once when the form opens. Every new point
 * (GPS, a searched address, a tapped or dragged pin) looks up the nearest
 * ward and preselects it in the district → taluka → ward cascade, which the
 * reporter can still change.
 */

import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { useQueryClient } from '@tanstack/react-query';
import type { NearestWardResponse } from '@civic/api-types';
import type { LocationSelection } from '@civic/domain';

import { logger } from '../../../utils/logger';
import { findAddressAt } from '../../locations/geocoding.utils';
import { locationsApi } from '../../locations/locations.api';
import type { PickedPoint } from '../../locations/AddressPicker';
import { EMPTY_LOCATION_SELECTION, fetchLocationSelection } from '../../locations/locations.queries';

export function useReportLocation() {
  const queryClient = useQueryClient();
  const [point, setPoint] = useState<PickedPoint | null>(null);
  const [address, setAddress] = useState('');
  const [selection, setSelection] = useState<LocationSelection>(EMPTY_LOCATION_SELECTION);
  const [nearestWard, setNearestWard] = useState<NearestWardResponse | null>(null);
  const nearestWardId = nearestWard?.id ?? null;
  const [isLocating, setIsLocating] = useState(true);
  const [isLocationDenied, setIsLocationDenied] = useState(false);

  // The nearest ward knows its taluka; its district and the picker's lists are loaded for it.
  useEffect(() => {
    if (!nearestWard) return undefined;
    let isCurrent = true;
    fetchLocationSelection(queryClient, {
      ward_id: nearestWard.id,
      ward_name: nearestWard.name,
      taluka_id: nearestWard.taluka_id,
    })
      .then((nearestSelection) => {
        if (isCurrent && nearestSelection.ward) setSelection(nearestSelection);
      })
      .catch((error) => logger.warn('ReportLocation', 'Could not load the places around the nearest ward', error));
    return () => {
      isCurrent = false;
    };
  }, [nearestWard, queryClient]);

  const findWardFor = useCallback(async (latitude: number, longitude: number) => {
    try {
      const ward = await locationsApi.findNearestWard(latitude, longitude);
      setNearestWard(ward ?? null);
    } catch (error) {
      logger.warn('ReportLocation', 'Ward lookup failed', error);
    }
  }, []);

  const locate = useCallback(async () => {
    setIsLocating(true);
    setIsLocationDenied(false);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setIsLocationDenied(true);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = position.coords;
      setPoint({ latitude, longitude });
      const placeAddress = await findAddressAt(latitude, longitude);
      if (placeAddress) setAddress(placeAddress);
      await findWardFor(latitude, longitude);
    } catch (error) {
      logger.warn('ReportLocation', 'Could not get the current position', error);
    } finally {
      setIsLocating(false);
    }
  }, [findWardFor]);

  useEffect(() => {
    locate();
  }, [locate]);

  const movePoint = (next: PickedPoint) => {
    setPoint(next);
    findWardFor(next.latitude, next.longitude);
  };

  const reset = () => {
    setPoint(null);
    setAddress('');
    setSelection(EMPTY_LOCATION_SELECTION);
    setNearestWard(null);
    locate();
  };

  return {
    point,
    address,
    selection,
    isLocating,
    isLocationDenied,
    isWardFromPoint: !!nearestWardId && selection.ward?.id === nearestWardId,
    movePoint,
    setAddress,
    setSelection,
    reset,
  };
}

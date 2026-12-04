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
import { findLocationSelection, type LocationSelection } from '@civic/domain';

import { logger } from '../../../utils/logger';
import { findAddressAt } from '../../locations/geocoding.utils';
import { locationsApi } from '../../locations/locations.api';
import { EMPTY_LOCATION_SELECTION } from '../../locations/LocationCascadePicker';
import type { PickedPoint } from '../../locations/AddressPicker';
import { useLocationTree } from '../../locations/useLocationTree';

export function useReportLocation() {
  const { tree } = useLocationTree();
  const [point, setPoint] = useState<PickedPoint | null>(null);
  const [address, setAddress] = useState('');
  const [selection, setSelection] = useState<LocationSelection>(EMPTY_LOCATION_SELECTION);
  const [nearestWardId, setNearestWardId] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(true);
  const [isLocationDenied, setIsLocationDenied] = useState(false);

  // The nearest ward may arrive before the tree; it is applied once both exist.
  useEffect(() => {
    if (nearestWardId && tree.length) setSelection(findLocationSelection(tree, { ward_id: nearestWardId }));
  }, [nearestWardId, tree]);

  const findWardFor = useCallback(async (latitude: number, longitude: number) => {
    try {
      const ward = await locationsApi.findNearestWard(latitude, longitude);
      setNearestWardId(ward?.id ?? null);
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
    setNearestWardId(null);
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

/**
 * Set where the citizen lives: a point on the map (required) and, optionally,
 * their home ward. Nearby-issue alerts and ward announcements use both.
 */

import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { LocationSelection } from '@civic/domain';
import type { UserResponse } from '@civic/api-types';

import { useT } from '@/i18n';
import { notify, notifyError } from '../../lib/notify';
import AddressPicker, { type PickedPoint } from '../locations/AddressPicker';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../locations/LocationCascadePicker';
import { useSavedLocationSelection } from '../locations/locations.queries';
import { profileApi } from './profile.api';
import ProfileSheet, { useFieldStyles } from './ProfileSheet';

interface HomeLocationModalProps {
  user: UserResponse;
  isVisible: boolean;
  onClose: () => void;
  onSaved: (user: UserResponse) => void;
}

function savedPoint(user: UserResponse): PickedPoint | null {
  return user.latitude != null && user.longitude != null
    ? { latitude: user.latitude, longitude: user.longitude }
    : null;
}

export default function HomeLocationModal({ user, isVisible, onClose, onSaved }: HomeLocationModalProps) {
  const t = useT();
  const fieldStyles = useFieldStyles();
  const savedSelection = useSavedLocationSelection(
    { district_id: user.district_id, taluka_id: user.taluka_id, ward_id: user.ward_id, ward_name: user.ward },
    { enabled: isVisible },
  );
  const [point, setPoint] = useState<PickedPoint | null>(null);
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState<LocationSelection>(EMPTY_LOCATION_SELECTION);
  const [isSaving, setIsSaving] = useState(false);
  // The map reads its starting region once, on mount, so it waits for the saved point.
  const [isPrepared, setIsPrepared] = useState(false);

  useEffect(() => {
    if (!isVisible) {
      setIsPrepared(false);
      return;
    }
    setPoint(savedPoint(user));
    setAddress('');
    setIsPrepared(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, user.id]);

  const savedLocation = savedSelection.data;
  useEffect(() => {
    if (isVisible && savedLocation) setLocation(savedLocation);
  }, [isVisible, savedLocation]);

  const save = async () => {
    if (!point) {
      notify.error(t('citizen.homeLocation.pointRequired'));
      return;
    }
    setIsSaving(true);
    try {
      const saved = await profileApi.updateMyProfile({
        latitude: point.latitude,
        longitude: point.longitude,
        ...(location.ward && { ward_id: location.ward.id, ward: location.ward.name }),
      });
      onSaved(saved);
      onClose();
      notify.success(t('citizen.homeLocation.saved'));
    } catch (error) {
      notifyError(error, t('citizen.homeLocation.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ProfileSheet
      title={t('citizen.homeLocation.title')}
      isVisible={isVisible}
      isSaving={isSaving}
      saveLabel={t('citizen.homeLocation.saveLabel')}
      onClose={onClose}
      onSave={save}
    >
      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>{t('citizen.homeLocation.locationLabel')}</Text>
        {isPrepared && (
          <AddressPicker point={point} address={address} onPointChange={setPoint} onAddressChange={setAddress} />
        )}
      </View>
      <LocationCascadePicker selection={location} onChange={setLocation} />
    </ProfileSheet>
  );
}

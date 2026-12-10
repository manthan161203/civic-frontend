/**
 * Set where the citizen lives: a point on the map (required) and, optionally,
 * their home ward. Nearby-issue alerts and ward announcements use both.
 */

import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { findLocationSelection, type LocationSelection } from '@civic/domain';
import type { UserResponse } from '@civic/api-types';

import { notify, notifyError } from '../../lib/notify';
import AddressPicker, { type PickedPoint } from '../locations/AddressPicker';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../locations/LocationCascadePicker';
import { useLocationTree } from '../locations/useLocationTree';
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
  const fieldStyles = useFieldStyles();
  const { tree } = useLocationTree({ enabled: isVisible });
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

  const { district_id: savedDistrictId, taluka_id: savedTalukaId, ward_id: savedWardId } = user;
  useEffect(() => {
    if (!isVisible || !tree.length) return;
    setLocation(
      findLocationSelection(tree, { district_id: savedDistrictId, taluka_id: savedTalukaId, ward_id: savedWardId }),
    );
  }, [isVisible, tree, savedDistrictId, savedTalukaId, savedWardId]);

  const save = async () => {
    if (!point) {
      notify.error('Set your home first — use GPS, search, or drag the pin.');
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
      notify.success('Home location updated.');
    } catch (error) {
      notifyError(error, 'Could not save your home location.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ProfileSheet
      title="Edit Home Location"
      isVisible={isVisible}
      isSaving={isSaving}
      saveLabel="Save Location"
      onClose={onClose}
      onSave={save}
    >
      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>Location</Text>
        {isPrepared && (
          <AddressPicker point={point} address={address} onPointChange={setPoint} onAddressChange={setAddress} />
        )}
      </View>
      <LocationCascadePicker selection={location} onChange={setLocation} />
    </ProfileSheet>
  );
}

/** Up to three photos from the camera or the library, compressed before upload. */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AppImage from '../../../components/AppImage';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

import { notify, notifyError } from '../../../lib/notify';
import { compressImage } from '../../../utils/imageUtils';
import { reportStyles } from './issueReport.styles';

export const MAX_REPORT_PHOTOS = 3;

export interface ReportPhoto {
  uri: string;
}

interface PhotoPickerProps {
  photos: ReportPhoto[];
  onChange: (photos: ReportPhoto[]) => void;
}

const PICKER_OPTIONS = { quality: 0.7, allowsEditing: true, aspect: [4, 3] as [number, number] };

export default function PhotoPicker({ photos, onChange }: PhotoPickerProps) {
  const add = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return;
    const uri = await compressImage(result.assets[0].uri);
    onChange([...photos, { uri }]);
  };

  const isFull = () => {
    if (photos.length < MAX_REPORT_PHOTOS) return false;
    notify.info('Three photos is the limit. Remove one to add another.');
    return true;
  };

  const takePhoto = async () => {
    if (isFull()) return;
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        notify.warn('Camera access is off. Enable it in Settings to take a photo.', 6000);
        return;
      }
      await add(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
    } catch (error) {
      notifyError(error, 'Could not open the camera.');
    }
  };

  const pickPhoto = async () => {
    if (isFull()) return;
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        notify.warn('Photo access is off. Enable it in Settings to attach pictures.', 6000);
        return;
      }
      await add(await ImagePicker.launchImageLibraryAsync({ ...PICKER_OPTIONS, mediaTypes: ['images'] }));
    } catch (error) {
      notifyError(error, 'Could not open your photo library.');
    }
  };

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.sectionTitle}>Photos (optional)</Text>
      <View style={styles.row}>
        {photos.map((photo, index) => (
          <View key={photo.uri} style={styles.thumb}>
            <AppImage source={{ uri: photo.uri }} style={styles.thumbImage} />
            <TouchableOpacity
              style={styles.remove}
              onPress={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}
              accessibilityRole="button"
              accessibilityLabel="Remove photo"
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="#ef4444" stroke="#fff" strokeWidth={2}>
                <Circle cx="12" cy="12" r="10" />
                <Line x1="15" y1="9" x2="9" y2="15" />
                <Line x1="9" y1="9" x2="15" y2="15" />
              </Svg>
            </TouchableOpacity>
          </View>
        ))}
        {photos.length < MAX_REPORT_PHOTOS && (
          <>
            <TouchableOpacity style={styles.add} onPress={takePhoto} accessibilityRole="button">
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth={2}>
                <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <Circle cx="12" cy="13" r="4" />
              </Svg>
              <Text style={styles.addText}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.add} onPress={pickPhoto} accessibilityRole="button">
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth={2}>
                <Rect x="3" y="3" width="18" height="18" rx="2" />
                <Circle cx="8.5" cy="8.5" r="1.5" />
                <Polyline points="21 15 16 10 5 21" />
              </Svg>
              <Text style={styles.addText}>Gallery</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const THUMB_SIZE = 80;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { position: 'relative', width: THUMB_SIZE, height: THUMB_SIZE },
  thumbImage: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: 8 },
  remove: { position: 'absolute', top: -8, right: -8 },
  add: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  addText: { fontSize: 11, color: '#9ca3af' },
});

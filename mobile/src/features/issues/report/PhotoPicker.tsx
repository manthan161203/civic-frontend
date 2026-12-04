/** Up to three photos from the camera or the library, compressed before upload. */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import AppImage from '../../../components/AppImage';
import * as ImagePicker from 'expo-image-picker';

import { notify, notifyError } from '../../../lib/notify';
import { compressImage } from '../../../utils/imageUtils';
import { useTheme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';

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
  const theme = useTheme();
  const reportStyles = useReportStyles();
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
      <Text style={reportStyles.question}>Add a photo</Text>
      <Text style={reportStyles.hint}>
        Optional, up to {MAX_REPORT_PHOTOS}. A photo helps the crew find the problem and bring the right tools.
      </Text>
      <View style={styles.row}>
        {photos.map((photo, index) => (
          <View key={photo.uri} style={styles.thumb}>
            <AppImage
              source={{ uri: photo.uri }}
              style={[styles.thumbImage, { borderRadius: theme.radius.md }]}
              accessibilityLabel={`Photo ${index + 1}`}
            />
            <Pressable
              style={styles.remove}
              onPress={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${index + 1}`}
            >
              <Ionicons name="close-circle" size={26} color={theme.colors.danger} />
            </Pressable>
          </View>
        ))}
        {photos.length < MAX_REPORT_PHOTOS && (
          <>
            <Pressable
              style={[styles.add, { borderRadius: theme.radius.md, borderColor: theme.colors['border-strong'] }]}
              onPress={takePhoto}
              accessibilityRole="button"
              accessibilityLabel="Take a photo"
            >
              <Ionicons name="camera-outline" size={26} color={theme.colors.primary} />
              <Text style={[theme.type.caption, { color: theme.colors.ink }]}>Camera</Text>
            </Pressable>
            <Pressable
              style={[styles.add, { borderRadius: theme.radius.md, borderColor: theme.colors['border-strong'] }]}
              onPress={pickPhoto}
              accessibilityRole="button"
              accessibilityLabel="Choose a photo from the gallery"
            >
              <Ionicons name="images-outline" size={26} color={theme.colors.primary} />
              <Text style={[theme.type.caption, { color: theme.colors.ink }]}>Gallery</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const THUMB_SIZE = 96;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  thumb: { position: 'relative', width: THUMB_SIZE, height: THUMB_SIZE },
  thumbImage: { width: THUMB_SIZE, height: THUMB_SIZE },
  remove: { position: 'absolute', top: -10, right: -10 },
  add: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
});

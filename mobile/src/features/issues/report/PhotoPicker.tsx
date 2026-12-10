/** Up to three photos from the camera or the library, compressed before upload. */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import AppImage from '../../../components/AppImage';
import Icon, { type IconName } from '../../../components/ui/Icon';
import IconButton from '../../../components/ui/IconButton';
import Pill from '../../../components/ui/Pill';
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

  const hero = photos[0];
  const canAdd = photos.length < MAX_REPORT_PHOTOS;

  const addTile = (icon: IconName, label: string, accessibilityLabel: string, onPress: () => void, isLarge: boolean) => (
    <Pressable
      style={({ pressed }) => [
        isLarge ? styles.addLarge : styles.addSmall,
        {
          borderRadius: theme.radius.md,
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors['primary-soft'],
        },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Icon name={icon} size={isLarge ? 28 : 22} color={theme.colors.primary} />
      <Text style={[theme.type.caption, theme.fonts.semibold, { color: theme.colors.primary }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question}>Add a photo</Text>
      <Text style={reportStyles.hint}>
        Optional, up to {MAX_REPORT_PHOTOS}. A photo helps the crew find the problem and bring the right tools.
      </Text>
      {hero ? (
        <View style={[styles.hero, { borderRadius: theme.radius.lg + 2 }]}>
          {/* The same photo is the first thumbnail below, which names it for screen readers. */}
          <AppImage
            source={{ uri: hero.uri }}
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
          <View style={styles.heroCount}>
            <Pill
              label={`${photos.length} / ${MAX_REPORT_PHOTOS} photos`}
              isOnPhoto
              accessibilityLabel={`${photos.length} of ${MAX_REPORT_PHOTOS} photos added`}
            />
          </View>
        </View>
      ) : null}
      <View style={styles.row}>
        {photos.map((photo, index) => (
          <View key={photo.uri} style={styles.thumb}>
            <AppImage
              source={{ uri: photo.uri }}
              style={[styles.thumbImage, { borderRadius: theme.radius.sm }]}
              accessibilityLabel={`Photo ${index + 1}`}
            />
            <IconButton
              icon="close"
              variant="frosted"
              size={28}
              iconSize={16}
              style={styles.remove}
              onPress={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}
              accessibilityLabel={`Remove photo ${index + 1}`}
            />
          </View>
        ))}
        {canAdd && (
          <>
            {addTile('camera', 'Camera', 'Take a photo', takePhoto, photos.length === 0)}
            {addTile('image-plus', 'Gallery', 'Choose a photo from the gallery', pickPhoto, photos.length === 0)}
          </>
        )}
      </View>
    </View>
  );
}

const THUMB_SIZE = 72;
const HERO_HEIGHT = 180;

const styles = StyleSheet.create({
  hero: { height: HERO_HEIGHT, overflow: 'hidden', marginBottom: 12 },
  heroCount: { position: 'absolute', left: 12, bottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { position: 'relative', width: THUMB_SIZE, height: THUMB_SIZE },
  thumbImage: { width: THUMB_SIZE, height: THUMB_SIZE },
  remove: { position: 'absolute', top: -8, right: -8 },
  addSmall: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  addLarge: {
    flex: 1,
    height: 128,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  pressed: { opacity: 0.75 },
});

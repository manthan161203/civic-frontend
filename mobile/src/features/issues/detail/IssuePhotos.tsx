/**
 * The issue's photos: a swipeable strip with a "2 of 3" count, and a full-screen viewer
 * that fades and scales in when a photo is tapped.
 *
 * Not a shared-element transition: Reanimated still ships those behind a feature flag,
 * so the viewer uses the token fade and scale, which turn off with reduce motion.
 */

import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion, ZoomIn } from 'react-native-reanimated';
import Ionicons from '@react-native-vector-icons/ionicons';
import { duration } from '@civic/ui-tokens';

import AppImage from '../../../components/AppImage';
import { useTheme } from '../../../theme';

const PHOTO_HEIGHT = 240;
const VIEWER_ENTER = ZoomIn.duration(duration.medium2).reduceMotion(ReduceMotion.System);
const BACKDROP_ENTER = FadeIn.duration(duration.short4).reduceMotion(ReduceMotion.System);
const BACKDROP_EXIT = FadeOut.duration(duration.short3).reduceMotion(ReduceMotion.System);

interface IssuePhotosProps {
  urls: string[];
  /** Read out for each photo, e.g. "Pothole photo". */
  description: string;
}

export default function IssuePhotos({ urls, description }: IssuePhotosProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (urls.length === 0) return null;

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setVisibleIndex(Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)));
  };

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={onScrollEnd}
      >
        {urls.map((url, index) => (
          <Pressable
            key={url}
            onPress={() => setOpenIndex(index)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${description} ${index + 1} of ${urls.length}. Opens full screen.`}
          >
            <AppImage source={{ uri: url }} style={{ width, height: PHOTO_HEIGHT }} />
          </Pressable>
        ))}
      </ScrollView>
      {urls.length > 1 && (
        <View
          style={[styles.counter, { backgroundColor: theme.colors.chrome, borderRadius: theme.radius.full }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={[theme.type.caption, { color: theme.colors['on-solid'] }]}>
            {visibleIndex + 1} of {urls.length}
          </Text>
        </View>
      )}

      <Modal visible={openIndex !== null} transparent animationType="none" onRequestClose={() => setOpenIndex(null)}>
        {openIndex !== null && (
          <Animated.View entering={BACKDROP_ENTER} exiting={BACKDROP_EXIT} style={styles.viewer}>
            <Animated.View entering={VIEWER_ENTER} style={styles.viewerImage}>
              <AppImage
                source={{ uri: urls[openIndex] }}
                style={styles.fill}
                contentFit="contain"
                accessibilityLabel={`${description} ${openIndex + 1} of ${urls.length}`}
              />
            </Animated.View>
            <Pressable
              onPress={() => setOpenIndex(null)}
              style={[styles.close, { borderRadius: theme.radius.full }]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close photo"
            >
              <Ionicons name="close" size={26} color="#ffffff" />
            </Pressable>
          </Animated.View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: { position: 'absolute', right: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, opacity: 0.85 },
  viewer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.92)', justifyContent: 'center' },
  viewerImage: { flex: 1, margin: 16 },
  fill: { width: '100%', height: '100%' },
  close: {
    position: 'absolute',
    top: 24,
    right: 16,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
});

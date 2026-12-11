/**
 * The issue's photos: a swipeable strip with a "2 / 3 photos" count, and a full-screen viewer
 * that fades and scales in when a photo is tapped. The strip fills the width it is given, so it
 * works as the screen's hero and inside a card alike.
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
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { duration } from '@civic/ui-tokens';

import { useT } from '@/i18n';

import AppImage from '../../../components/AppImage';
import IconButton from '../../../components/ui/IconButton';
import Pill from '../../../components/ui/Pill';
import { useTheme, withAlpha } from '../../../theme';

const DEFAULT_PHOTO_HEIGHT = 240;
const VIEWER_BACKDROP_ALPHA = 0.94;
const VIEWER_ENTER = ZoomIn.duration(duration.medium2).reduceMotion(ReduceMotion.System);
const BACKDROP_ENTER = FadeIn.duration(duration.short4).reduceMotion(ReduceMotion.System);
const BACKDROP_EXIT = FadeOut.duration(duration.short3).reduceMotion(ReduceMotion.System);

interface IssuePhotosProps {
  urls: string[];
  /** Read out for each photo, e.g. "Pothole photo". */
  description: string;
  height?: number;
  /** How far above the bottom edge the count sits; the hero lifts it clear of the sheet. */
  counterOffset?: number;
}

export default function IssuePhotos({
  urls,
  description,
  height = DEFAULT_PHOTO_HEIGHT,
  counterOffset = 12,
}: IssuePhotosProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const width = measuredWidth ?? window.width;
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (urls.length === 0) return null;

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setVisibleIndex(Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)));
  };

  const measure = (event: LayoutChangeEvent) => setMeasuredWidth(event.nativeEvent.layout.width);

  return (
    <View onLayout={measure}>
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
            accessibilityLabel={t('issue.photos.openA11y', { description, index: index + 1, total: urls.length })}
          >
            <AppImage source={{ uri: url }} style={{ width, height }} accessibilityIgnoresInvertColors />
          </Pressable>
        ))}
      </ScrollView>
      {urls.length > 1 && (
        <View
          style={[styles.counter, { bottom: counterOffset }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Pill label={t('issue.photos.counter', { index: visibleIndex + 1, total: urls.length })} isOnPhoto />
        </View>
      )}

      <Modal visible={openIndex !== null} transparent animationType="none" onRequestClose={() => setOpenIndex(null)}>
        {openIndex !== null && (
          <Animated.View
            entering={BACKDROP_ENTER}
            exiting={BACKDROP_EXIT}
            style={[styles.viewer, { backgroundColor: withAlpha(theme.colors.ink, VIEWER_BACKDROP_ALPHA) }]}
          >
            <Animated.View entering={VIEWER_ENTER} style={styles.viewerImage}>
              <AppImage
                source={{ uri: urls[openIndex] }}
                style={styles.fill}
                contentFit="contain"
                accessibilityLabel={t('issue.photos.viewerA11y', { description, index: openIndex + 1, total: urls.length })}
              />
            </Animated.View>
            <IconButton
              icon="close"
              accessibilityLabel={t('issue.photos.close')}
              onPress={() => setOpenIndex(null)}
              variant="glass"
              size={48}
              iconSize={24}
              style={[styles.close, { top: insets.top + 12 }]}
            />
          </Animated.View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: { position: 'absolute', left: 16 },
  viewer: { flex: 1, justifyContent: 'center' },
  viewerImage: { flex: 1, margin: 16 },
  fill: { width: '100%', height: '100%' },
  close: { position: 'absolute', right: 16 },
});

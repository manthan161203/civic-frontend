import { Image, type ImageProps } from 'expo-image';

import { duration } from '@civic/ui-tokens';

/**
 * Every photo in the app: expo-image caches to memory and disk (an issue photo is downloaded
 * once, not on every list render), fades in over the short token duration instead of popping,
 * and fills its box by default.
 */
export default function AppImage({
  contentFit = 'cover',
  transition = duration.short4,
  cachePolicy = 'memory-disk',
  ...props
}: ImageProps) {
  return <Image contentFit={contentFit} transition={transition} cachePolicy={cachePolicy} {...props} />;
}

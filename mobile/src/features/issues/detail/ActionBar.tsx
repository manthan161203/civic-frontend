/**
 * Upvote, save, report and share: the actions any reader has.
 *
 * Upvote and save change at once (the hook rolls them back if the server refuses), so
 * they are never disabled while a request runs. Each button is at least 48 dp tall, says
 * whether it is on (`selected`), and its icon pops when it turns on.
 */

import { useEffect, useRef, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import Ionicons from '@react-native-vector-icons/ionicons';

import { PRESSED_SCALE, springConfig } from '../../../lib/motion';
import { useTheme, type Theme } from '../../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS_SPRING = springConfig('effectsFast');
const POP_SPRING = springConfig('spatialFast');
const POP_SCALE = 1.25;
const ICON_SIZE = 20;

interface ActionBarProps {
  upvoteCount: number;
  isUpvoted: boolean;
  isBookmarked: boolean;
  onUpvote: () => void;
  onBookmark: () => void;
  onFlag: () => void;
  onShare: () => void;
}

interface FeedbackButtonProps {
  icon: IconName;
  activeIcon?: IconName;
  label: string;
  accessibilityLabel: string;
  isActive?: boolean;
  onPress: () => void;
  theme: Theme;
}

function FeedbackButton({
  icon,
  activeIcon,
  label,
  accessibilityLabel,
  isActive = false,
  onPress,
  theme,
}: FeedbackButtonProps) {
  const pressScale = useSharedValue(1);
  const iconScale = useSharedValue(1);
  const wasActive = useRef(isActive);

  useEffect(() => {
    if (isActive && !wasActive.current) {
      iconScale.set(withSequence(withSpring(POP_SCALE, POP_SPRING), withSpring(1, POP_SPRING)));
    }
    wasActive.current = isActive;
  }, [isActive, iconScale]);

  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.get() }] }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale.get() }] }));
  const color = isActive ? theme.colors.primary : theme.colors['ink-muted'];

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => pressScale.set(withSpring(PRESSED_SCALE, PRESS_SPRING))}
      onPressOut={() => pressScale.set(withSpring(1, PRESS_SPRING))}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isActive }}
      style={[
        styles.button,
        { borderRadius: theme.radius.full, backgroundColor: isActive ? theme.colors['primary-soft'] : 'transparent' },
        pressStyle,
      ]}
    >
      <Animated.View style={iconStyle}>
        <Ionicons name={isActive && activeIcon ? activeIcon : icon} size={ICON_SIZE} color={color} />
      </Animated.View>
      <Text style={[theme.type.label, { color }, isActive && styles.activeText]}>{label}</Text>
    </AnimatedPressable>
  );
}

export default function ActionBar({
  upvoteCount,
  isUpvoted,
  isBookmarked,
  onUpvote,
  onBookmark,
  onFlag,
  onShare,
}: ActionBarProps) {
  const theme = useTheme();
  const upvoteWord = upvoteCount === 1 ? 'upvote' : 'upvotes';

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider, gap: theme.space[1] },
      ]}
    >
      <FeedbackButton
        icon="arrow-up-circle-outline"
        activeIcon="arrow-up-circle"
        label={String(upvoteCount)}
        accessibilityLabel={`${isUpvoted ? 'Remove your upvote' : 'Upvote'}, ${upvoteCount} ${upvoteWord}`}
        isActive={isUpvoted}
        onPress={onUpvote}
        theme={theme}
      />
      <FeedbackButton
        icon="bookmark-outline"
        activeIcon="bookmark"
        label={isBookmarked ? 'Saved' : 'Save'}
        accessibilityLabel={isBookmarked ? 'Remove from saved' : 'Save this issue'}
        isActive={isBookmarked}
        onPress={onBookmark}
        theme={theme}
      />
      <FeedbackButton icon="flag-outline" label="Report" accessibilityLabel="Report this issue" onPress={onFlag} theme={theme} />
      <FeedbackButton
        icon="share-social-outline"
        label="Share"
        accessibilityLabel="Share this issue"
        onPress={onShare}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
  },
  activeText: { fontWeight: '700' },
});

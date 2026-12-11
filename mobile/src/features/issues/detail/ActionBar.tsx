/**
 * The sticky bar at the bottom of the issue screen: save, comment, and upvote ("this affects me
 * too"). Report and share sit at the top of the screen.
 *
 * Upvote and save change at once (the hook rolls them back if the server refuses), so they are
 * never disabled while a request runs. Each control is at least 48 dp, says whether it is on
 * (`selected`), and the save icon pops when it turns on (reduced motion: no pop).
 */

import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import { springConfig } from '../../../lib/motion';
import { useTheme, withAlpha } from '../../../theme';

const POP_SPRING = springConfig('spatialFast');
const POP_SCALE = 1.25;
const BAR_ALPHA = 0.96;
const SAVE_SIZE = 52;

interface ActionBarProps {
  upvoteCount: number;
  isUpvoted: boolean;
  isBookmarked: boolean;
  onUpvote: () => void;
  onBookmark: () => void;
  /** Scrolls to the comment box. */
  onComment: () => void;
  bottomInset: number;
  /**
   * The issue is resolved or closed: the resolved actions on the screen hold its one primary
   * button, so upvote steps down to a secondary button.
   */
  isFinished?: boolean;
}

export default function ActionBar({
  upvoteCount,
  isUpvoted,
  isBookmarked,
  onUpvote,
  onBookmark,
  onComment,
  bottomInset,
  isFinished = false,
}: ActionBarProps) {
  const theme = useTheme();
  const { colors } = theme;
  const t = useT();
  const iconScale = useSharedValue(1);
  const wasBookmarked = useRef(isBookmarked);

  useEffect(() => {
    if (isBookmarked && !wasBookmarked.current) {
      iconScale.set(withSequence(withSpring(POP_SCALE, POP_SPRING), withSpring(1, POP_SPRING)));
    }
    wasBookmarked.current = isBookmarked;
  }, [isBookmarked, iconScale]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale.get() }] }));

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: withAlpha(colors.surface, BAR_ALPHA),
          borderTopColor: colors.border,
          paddingBottom: Math.max(bottomInset, 12) + 2,
        },
      ]}
    >
      <Pressable
        onPress={onBookmark}
        accessibilityRole="button"
        accessibilityLabel={isBookmarked ? t('issue.actionBar.unsave') : t('issue.actionBar.save')}
        accessibilityState={{ selected: isBookmarked }}
        style={({ pressed }) => [
          styles.save,
          {
            borderRadius: theme.radius.full,
            borderColor: isBookmarked ? colors.primary : colors.border,
            backgroundColor: isBookmarked ? colors['primary-soft'] : colors.surface,
          },
          pressed && styles.pressed,
        ]}
      >
        <Animated.View style={iconStyle}>
          <Icon
            name="bookmark"
            size={20}
            color={isBookmarked ? colors.primary : colors['ink-muted']}
            fill={isBookmarked ? colors.primary : 'none'}
          />
        </Animated.View>
      </Pressable>
      <Button variant="secondary" onPress={onComment} style={styles.comment} accessibilityLabel={t('issue.actionBar.comment')}>
        {t('issue.actionBar.comment')}
      </Button>
      <Button
        variant={isUpvoted || isFinished ? 'secondary' : 'primary'}
        icon="upvote"
        onPress={onUpvote}
        style={styles.upvote}
        accessibilityLabel={t(isUpvoted ? 'issue.actionBar.removeUpvoteHint' : 'issue.actionBar.upvoteHint', { count: upvoteCount })}
      >
        {t(isUpvoted ? 'issue.actionBar.upvoted' : 'issue.actionBar.upvote', { count: upvoteCount })}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  save: { width: SAVE_SIZE, height: SAVE_SIZE, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  pressed: { opacity: 0.75 },
  // Less side padding than a standard button, so "Comment" and "Upvoted · 12" both fit on a
  // narrow phone next to the save button instead of being cut to "Comm…".
  comment: { flex: 1, paddingHorizontal: 12 },
  upvote: { flex: 1.2, paddingHorizontal: 12 },
});

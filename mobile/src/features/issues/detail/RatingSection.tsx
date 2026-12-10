/**
 * The reporter rates a resolved issue from one to five stars, once. A one-star rating
 * reopens the issue (see `useIssueDetail.rate`), and the hint says so before the tap.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import Icon from '../../../components/ui/Icon';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';

const STARS = [1, 2, 3, 4, 5];
const STAR_TARGET_SIZE = 48;

interface RatingSectionProps {
  rating: number | null | undefined;
  isSubmitting: boolean;
  onRate: (rating: number) => void;
}

export default function RatingSection({ rating, isSubmitting, onRate }: RatingSectionProps) {
  const theme = useTheme();
  const starColor = theme.colors.saffron;

  if (rating) {
    return (
      <DetailSection title="Your rating">
        <View style={styles.row} accessible accessibilityLabel={`You rated the fix ${rating} out of 5`}>
          {STARS.map((star) => (
            <Icon
              key={star}
              name="star"
              size={26}
              color={rating >= star ? theme.colors['saffron-strong'] : theme.colors['border-strong']}
              fill={rating >= star ? starColor : 'none'}
            />
          ))}
        </View>
        <Text style={[theme.type.caption, styles.hint, { color: theme.colors['ink-muted'] }]}>
          Thank you. Ratings show officials which fixes hold up.
        </Text>
      </DetailSection>
    );
  }

  return (
    <DetailSection title="Rate the fix">
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Rate the fix from 1 to 5 stars">
        {STARS.map((star) => (
          <Pressable
            key={star}
            onPress={() => onRate(star)}
            disabled={isSubmitting}
            style={({ pressed }) => [styles.star, pressed && styles.pressed]}
            accessibilityRole="radio"
            accessibilityLabel={`${star} star${star === 1 ? '' : 's'}`}
            accessibilityState={{ disabled: isSubmitting }}
          >
            <Icon name="star" size={30} color={theme.colors['saffron-strong']} />
          </Pressable>
        ))}
      </View>
      <Text style={[theme.type.caption, styles.hint, { color: theme.colors['ink-muted'] }]}>
        One star means it is not fixed, and sends the issue back for review.
      </Text>
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
  star: { width: STAR_TARGET_SIZE, height: STAR_TARGET_SIZE, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  hint: { textAlign: 'center', marginTop: 8 },
});

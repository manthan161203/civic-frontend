/**
 * The reporter rates a resolved issue from one to five stars, once. A
 * one-star rating reopens the issue (see `useIssueDetail.rate`).
 */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { detailStyles } from './issueDetail.styles';

const STARS = [1, 2, 3, 4, 5];

interface RatingSectionProps {
  rating: number | null | undefined;
  isSubmitting: boolean;
  onRate: (rating: number) => void;
}

export default function RatingSection({ rating, isSubmitting, onRate }: RatingSectionProps) {
  if (rating) {
    return (
      <View style={detailStyles.section}>
        <View style={styles.thanks}>
          <Ionicons name="checkmark-circle" size={40} color="#059669" />
          <Text style={styles.thanksTitle}>Thank you for your feedback!</Text>
          <Text style={styles.thanksText}>Your rating helps us improve our service</Text>
          <View style={styles.starsShown}>
            {STARS.map((star) => (
              <Ionicons
                key={star}
                name={rating >= star ? 'star' : 'star-outline'}
                size={24}
                color={rating >= star ? '#f59e0b' : '#d1d5db'}
              />
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={detailStyles.section}>
      <Text style={detailStyles.sectionTitle}>Rate Resolution</Text>
      <View style={styles.starsToTap}>
        {STARS.map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => onRate(star)}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={`${star} star${star === 1 ? '' : 's'}`}
          >
            <Ionicons name="star-outline" size={32} color="#f59e0b" />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.hint}>Tap a star to rate the resolution</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  thanks: { alignItems: 'center', paddingVertical: 24, backgroundColor: '#f0fdf4', borderRadius: 12, padding: 16 },
  thanksTitle: { fontSize: 16, fontWeight: '700', color: '#059669', marginTop: 12 },
  thanksText: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  starsShown: { flexDirection: 'row', gap: 8, marginTop: 16, justifyContent: 'center' },
  starsToTap: { flexDirection: 'row', gap: 8, justifyContent: 'center', paddingVertical: 8 },
  hint: { fontSize: 12, color: '#9ca3af', textAlign: 'center', marginTop: 4 },
});

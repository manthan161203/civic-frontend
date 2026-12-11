/** Under a resolved issue in the citizen's own list: rate the fix, and close the issue. */

import { Pressable, StyleSheet, View } from 'react-native';
import type { IssueResponse } from '@civic/api-types';

import { useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import { useTheme } from '../../../theme';

const STARS = [1, 2, 3, 4, 5];

interface ResolvedIssueActionsProps {
  issue: IssueResponse;
  onRate: (issue: IssueResponse, stars: number) => void;
  onClose: (issue: IssueResponse) => void;
}

export default function ResolvedIssueActions({ issue, onRate, onClose }: ResolvedIssueActionsProps) {
  const theme = useTheme();
  const t = useT();
  return (
    <View style={styles.row}>
      {!issue.citizen_rating ? (
        <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel={t('issue.rating.title')}>
          {STARS.map((star) => (
            <Pressable
              key={star}
              onPress={() => onRate(issue, star)}
              style={styles.star}
              accessibilityRole="radio"
              accessibilityLabel={t('issue.homeCard.starA11y', { star, total: STARS.length })}
            >
              <Icon name="star" size={22} color={theme.colors['saffron-strong']} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.flex} />
      )}
      <Button
        variant="success"
        size="sm"
        icon="check-circle"
        onPress={() => onClose(issue)}
        accessibilityLabel={t('issue.homeCard.closeA11y')}
      >
        {t('issue.homeCard.close')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: 16,
    paddingTop: 6,
  },
  stars: { flexDirection: 'row' },
  star: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});

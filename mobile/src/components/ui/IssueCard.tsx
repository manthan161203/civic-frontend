/**
 * One issue (docs/DESIGN-SYSTEM.md, section 1): its photo, status chip, what is wrong, where and
 * how long ago, and the 4-step track. Read out as one sentence, so a screen reader does not stop
 * on every part.
 *
 * - `row` (a feed or a list): the photo on the left, the text on the right;
 * - `tile` (the "Trending near you" carousel): a fixed-width card with the photo on top, the
 *   status and the upvotes on the photo.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { IssueResponse } from '@civic/api-types';
import { formatRelativeTime, getImageUrl, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

import { BASE_URL } from '../../api/client';
import { useTheme } from '../../theme';
import AppImage from '../AppImage';
import Card from './Card';
import Icon from './Icon';
import IssueTrack from './IssueTrack';
import Pill, { PriorityPill, StatusPill } from './Pill';
import { useLanguage, useLocaleTag, useT, type Translate } from '@/i18n';

const ROW_THUMB_SIZE = 84;
const TILE_WIDTH = 232;
const TILE_PHOTO_HEIGHT = 104;
const ACTIVE_STATUSES = ['assigned', 'in_progress'];

function describeOwner(issue: IssueResponse, t: Translate): string | null {
  const worker = issue.assigned_worker_name;
  if (worker) {
    return ACTIVE_STATUSES.includes(issue.status)
      ? t('components.issueCard.withWorker', { worker })
      : t('components.issueCard.fixedBy', { worker });
  }
  return issue.status === 'open' ? t('components.issueCard.waitingForWorker') : null;
}

interface IssueCardProps {
  issue: IssueResponse;
  onPress: () => void;
  variant?: 'row' | 'tile';
  /** A distance worked out by the screen ("350 m"); shown before the age when given. */
  distanceLabel?: string | null;
  style?: StyleProp<ViewStyle>;
}

export default function IssueCard({ issue, onPress, variant = 'row', distanceLabel, style }: IssueCardProps) {
  const language = useLanguage();
  const localeTag = useLocaleTag();
  const t = useT();
  const theme = useTheme();
  const { colors } = theme;
  const photo = getImageUrl(issue.before_photos?.[0], BASE_URL);
  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type, language);
  const title = issue.description || typeLabel;
  const place = issue.address || issue.ward || t('components.issueCard.placeMissing');
  const age = issue.created_at ? formatRelativeTime(issue.created_at, undefined, localeTag) : null;
  const meta = [distanceLabel, age].filter(Boolean).join(' · ');
  const owner = describeOwner(issue, t);
  const upvotes = issue.upvote_count || 0;
  const comments = issue.comment_count || 0;
  const upvotesLabel = t('components.issueCard.upvotes', { count: upvotes });
  // Read out as separate sentences; each is whole in its own language.
  const label = [
    t('components.issueCard.accessibilitySummary', {
      type: typeLabel,
      status: getIssueStatusLabel(issue.status, language),
      title,
      place,
    }),
    age ? t('components.issueCard.reportedAgo', { age }) : null,
    t('components.issueCard.counts', {
      upvotes: upvotesLabel,
      comments: t('components.issueCard.comments', { count: comments }),
    }),
  ]
    .filter(Boolean)
    .join(' ');

  const placeholder = (size: { width: number | '100%'; height: number }) => (
    <View style={[styles.placeholder, size, { backgroundColor: colors['primary-soft'] }]}>
      <Icon name="image" size={26} color={colors.primary} />
    </View>
  );

  if (variant === 'tile') {
    return (
      <Card onPress={onPress} padding={0} accessibilityLabel={label} style={[styles.tile, style]}>
        <View style={styles.tilePhoto}>
          {photo ? (
            <AppImage source={{ uri: photo }} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          ) : (
            placeholder({ width: '100%', height: TILE_PHOTO_HEIGHT })
          )}
          <View style={styles.tileChips}>
            <StatusPill status={issue.status} />
            <Pill label={`▲ ${upvotes}`} isOnPhoto accessibilityLabel={upvotesLabel} />
          </View>
        </View>
        <View style={styles.tileBody}>
          <Text style={[theme.type.label, theme.fonts.bold, { color: colors.ink }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={1}>
            {meta || place}
          </Text>
          <IssueTrack status={issue.status} />
        </View>
      </Card>
    );
  }

  return (
    <Card onPress={onPress} padding={12} accessibilityLabel={label} style={[styles.row, style]}>
      <View style={styles.rowInner}>
        {photo ? (
          <AppImage
            source={{ uri: photo }}
            style={[styles.thumb, { borderRadius: theme.radius.md }]}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={{ borderRadius: theme.radius.md, overflow: 'hidden' }}>
            {placeholder({ width: ROW_THUMB_SIZE, height: ROW_THUMB_SIZE })}
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.pills}>
            <StatusPill status={issue.status} />
            {issue.priority ? <PriorityPill priority={issue.priority} /> : null}
          </View>
          <Text style={[theme.type.label, theme.fonts.bold, { color: colors.ink }]} numberOfLines={2}>
            {title}
          </Text>
          <View style={styles.meta}>
            <Icon name="pin" size={13} color={colors['ink-subtle']} />
            <Text style={[theme.type.caption, styles.flex, { color: colors['ink-subtle'] }]} numberOfLines={1}>
              {meta ? `${place} · ${meta}` : place}
            </Text>
          </View>
          <View style={styles.meta}>
            <Text style={[theme.type.caption, styles.flex, { color: colors['ink-muted'] }]} numberOfLines={1}>
              {owner ?? ''}
            </Text>
            <Icon name="upvote" size={14} color={colors['ink-subtle']} />
            <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>{upvotes}</Text>
            <View style={styles.gap} />
            <Icon name="message" size={13} color={colors['ink-subtle']} />
            <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>{comments}</Text>
          </View>
        </View>
      </View>
      <View style={styles.track}>
        <IssueTrack status={issue.status} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { width: TILE_WIDTH },
  tilePhoto: { height: TILE_PHOTO_HEIGHT },
  tileChips: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tileBody: { padding: 12, gap: 4 },
  row: { marginHorizontal: 16, marginTop: 12 },
  rowInner: { flexDirection: 'row', gap: 12 },
  thumb: { width: ROW_THUMB_SIZE, height: ROW_THUMB_SIZE },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 5, minWidth: 0 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flex: { flex: 1 },
  gap: { width: 6 },
  track: { marginTop: 12 },
});

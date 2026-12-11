/** The fix: the worker's after photos and note, once there is something to show. */

import { StyleSheet, Text, View } from 'react-native';
import { getImageUrl } from '@civic/domain';
import type { IssueResponse } from '@civic/api-types';

import { splitAtPlaceholder, useT } from '@/i18n';

import { BASE_URL } from '../../../api/client';
import { useTheme } from '../../../theme';
import DetailSection from './DetailSection';
import IssuePhotos from './IssuePhotos';

/** A reopened issue keeps its old note behind this prefix (backend REOPENED_NOTE_PREFIX); it is not the fix. */
const REOPENED_NOTE_PREFIX = '[REOPENED]';
const PHOTO_HEIGHT = 200;

export default function ResolutionSection({ issue }: { issue: IssueResponse }) {
  const theme = useTheme();
  const t = useT();
  const photoUrls = (issue.after_photos ?? [])
    .map((path) => getImageUrl(path, BASE_URL))
    .filter((url): url is string => Boolean(url));
  const note = issue.resolution_notes?.startsWith(REOPENED_NOTE_PREFIX) ? null : issue.resolution_notes;
  if (photoUrls.length === 0 && !note) return null;
  const [noteLabel, afterNote] = splitAtPlaceholder(t('issue.resolution.workerNote'), 'note');

  return (
    <DetailSection title={t('issue.resolution.title')}>
      {photoUrls.length > 0 && (
        <View style={[styles.photos, { borderRadius: theme.radius.md }]}>
          <IssuePhotos urls={photoUrls} description={t('issue.resolution.photoDescription')} height={PHOTO_HEIGHT} />
        </View>
      )}
      {note ? (
        <Text style={[theme.type.body, styles.note, { color: theme.colors.ink }]}>
          <Text style={[theme.fonts.semibold, { color: theme.colors['ink-muted'] }]}>{noteLabel}</Text>
          {note}
          {afterNote}
        </Text>
      ) : null}
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  photos: { overflow: 'hidden' },
  note: { marginTop: 10 },
});

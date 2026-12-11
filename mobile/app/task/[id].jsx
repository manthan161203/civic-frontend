import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppImage from '../../src/components/AppImage';
import * as ImagePicker from 'expo-image-picker';
import { runOrQueue, ACTIONS } from '../../src/api/offlineQueue';
import { Redirect, useLocalSearchParams, useNavigation, useRouter, useFocusEffect } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import { useAuthStore } from '../../src/store/authStore';
import { hasTaskCoordinates, openTaskDirections } from '../../src/features/workers/workerTask.utils';
import { issuesApi } from '../../src/features/issues/issues.api';
import { flattenComments, issueFeedbackApi } from '../../src/features/issues/feedback/issueFeedback.api';
import { appendPhoto } from '../../src/features/issues/photoForm.utils';
import { BASE_URL } from '../../src/api/client';
import { getErrorMessage, getFieldErrors } from '@civic/api-client';
import { ADMIN_ROLES } from '@civic/api-types';
import { formatDateTime, getImageUrl, getIssueTypeLabel, getRoleLabel } from '@civic/domain';
import { compressImage } from '../../src/utils/imageUtils';
import { ListSkeleton } from '../../src/components/Skeleton';
import ErrorState, { EmptyState } from '../../src/components/ErrorState';
import Button from '../../src/components/ui/Button';
import Card from '../../src/components/ui/Card';
import Icon from '../../src/components/ui/Icon';
import IssueTrack from '../../src/components/ui/IssueTrack';
import Pill, { PriorityPill, StatusPill } from '../../src/components/ui/Pill';
import Sheet from '../../src/components/ui/Sheet';
import TextField from '../../src/components/ui/TextField';
import { notify, notifyError } from '../../src/lib/notify';
import { haptics } from '../../src/lib/haptics';
import { useTheme } from '../../src/theme';
import { getLanguage, t, useLanguage, useLocaleTag } from '@/i18n';

/** The server refuses a shorter block reason (422); checked here so the sheet can say so. */
const MIN_BLOCK_REASON_LENGTH = 3;

// "Other" carries the reporter's own words; every other type has a label.
const describeTaskType = (task) => task.custom_issue_type_label || getIssueTypeLabel(task.issue_type, getLanguage());

/** The message to show for a failed action: the field's own message for a 422, not "correct the fields". */
function describeActionError(error, fallback) {
  const fieldErrors = getFieldErrors(error);
  const firstFieldMessage = fieldErrors ? Object.values(fieldErrors)[0] : null;
  return firstFieldMessage || getErrorMessage(error, fallback);
}

/*
 * The task screen is a worker's (Resolve, Reject, Block, internal notes). Anyone else opening
 * `civic://task/<id>` saw it, and the server then refused every action (B50): a citizen goes to
 * the issue screen for the same issue instead.
 */
export default function TaskRoute() {
  const { id } = useLocalSearchParams();
  const role = useAuthStore((state) => state.user?.role);
  if (role && role !== 'worker') return <Redirect href={`/issue/${encodeURIComponent(String(id))}`} />;
  return <TaskDetailScreen />;
}

function TaskDetailScreen() {
  const language = useLanguage();
  const localeTag = useLocaleTag();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const router = useRouter();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [reasonModal, setReasonModal] = useState(null); // 'reject' | 'block' | null
  const [reasonText, setReasonText] = useState('');
  const [reasonError, setReasonError] = useState(null);
  const [isSubmittingReason, setIsSubmittingReason] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [notesLoading, setNotesLoading] = useState(false);
  const [notes, setNotes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [loadedIssue, comments] = await Promise.all([
        issuesApi.get(id),
        issueFeedbackApi.listComments(id),
      ]);
      setIssue(loadedIssue);
      setNotes(flattenComments(comments).filter((comment) => comment.is_internal));
      setLoadError(null);
      navigation.setOptions({ title: describeTaskType(loadedIssue) || t('worker.task.fallbackTitle') });
    } catch (err) {
      // Kept in state rather than announced and forgotten: a worker standing at
      // the site needs the retry button, not a dismissed alert.
      setLoadError(err);
    }
  }, [id]);

  const loadNotes = useCallback(async () => {
    try {
      const comments = await issueFeedbackApi.listComments(id);
      setNotes(flattenComments(comments).filter((comment) => comment.is_internal));
    } catch {}
  }, [id]);

  useEffect(() => { loadAll().finally(() => setLoading(false)); }, [id]);

  useFocusEffect(useCallback(() => { loadAll(); }, [loadAll]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const accept = async () => {
    setActionLoading(true);
    try {
      /*
       * Accepting a task is the one action a worker most often takes with no
       * signal — they are standing at the site. `runOrQueue` sends it now if it
       * can, and otherwise stores it for replay through POST /sync.
       *
       * The queued action is `start_task`, not `accept_task`, and the
       * difference matters. `accept_task` 400s unless the issue is in exactly
       * `assigned` state; `start_task` moves `assigned` or `open` to
       * `in_progress` and is otherwise a no-op. A queued action can drain hours
       * later, by which time an admin may have reassigned or escalated the
       * task — under `accept_task` the worker's accept would be rejected and
       * silently lost, whereas `start_task` converges on the state the worker
       * intended. Online, where the state is current, the strict route is
       * still the right one.
       */
      const { queued } = await runOrQueue(() => workersApi.acceptTask(id), ACTIONS.START_TASK, {
        issueId: id,
      });
      setIssue((prev) => ({ ...prev, status: 'in_progress' }));
      if (queued) notify.warn(t('worker.task.savedOffline'), 5000);
      else notify.success(t('worker.task.accepted'));
    } catch (err) {
      notifyError(err, t('worker.task.acceptFailed'));
    }
    setActionLoading(false);
  };

  const openReasonSheet = (kind) => {
    setReasonText('');
    setReasonError(null);
    setReasonModal(kind);
  };

  const reject = () => openReasonSheet('reject');

  const resolve = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        notify.warn(t('worker.task.cameraOff'), 6000);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7, allowsEditing: true, aspect: [4, 3],
      });
      if (result.canceled) return;

      setActionLoading(true);
      const compressedUri = await compressImage(result.assets[0].uri);
      const form = new FormData();
      // A real image file on the web too: a browser sent the old `{ uri }` object as text (422).
      await appendPhoto(form, 'after_photo', { uri: compressedUri, name: 'after.jpg', type: 'image/jpeg' });
      await workersApi.resolveTask(id, form);
      setIssue((prev) => ({ ...prev, status: 'resolved' }));
      notify.success(t('worker.task.resolved'));
    } catch (err) {
      notify.error(describeActionError(err, t('worker.task.resolveFailed')));
    }
    setActionLoading(false);
  };

  const block = () => openReasonSheet('block');

  const addNote = async () => {
    const body = noteInput.trim();
    if (!body) return;
    setNotesLoading(true);
    try {
      const { queued } = await runOrQueue(
        // Task notes are internal: the citizen never sees them (the server honours
        // is_internal only for staff).
        () => issueFeedbackApi.addComment(id, { body, is_internal: true }),
        ACTIONS.ADD_NOTE,
        // The offline replay reads `payload["notes"]` (plural) and posts the same
        // internal comment as the online path.
        { issueId: id, payload: { notes: body } },
      );
      setNoteInput('');
      if (queued) {
        notify.warn(t('worker.task.noteSavedOffline'), 5000);
      } else {
        await loadNotes();
        haptics.success();
      }
    } catch (err) {
      notifyError(err, t('worker.task.noteFailed'));
    }
    setNotesLoading(false);
  };

  // The sheet stays open until the server accepts the reason, so a mistake can be fixed in place.
  const submitReason = async () => {
    const reason = reasonText.trim();
    if (!reason || isSubmittingReason) return;
    if (reasonModal === 'block' && reason.length < MIN_BLOCK_REASON_LENGTH) {
      setReasonError(t('worker.task.blockReasonTooShort', { min: MIN_BLOCK_REASON_LENGTH }));
      return;
    }
    setReasonError(null);
    setIsSubmittingReason(true);
    try {
      if (reasonModal === 'reject') {
        await workersApi.rejectTask(id, reason);
        setReasonModal(null);
        // Leaving immediately is right — the task is no longer theirs, so the
        // screen behind the old "OK" button showed stale work.
        notify.success(t('worker.task.rejected'));
        router.back();
      } else {
        await workersApi.blockTask(id, reason);
        setReasonModal(null);
        /*
         * `is_blocked`, not `status`. Blocking does not change the status —
         * it sets a boolean alongside it — so writing `status: 'blocked'`
         * optimistically put a value in state that the server can never send
         * back, and the screen reverted the moment it refocused and refetched.
         */
        setIssue((prev) => ({ ...prev, is_blocked: true, blocked_reason: reason }));
        notify.success(t('worker.task.blockReported'));
      }
    } catch (err) {
      setReasonError(
        describeActionError(err, t(reasonModal === 'reject' ? 'worker.task.rejectFailed' : 'worker.task.blockFailed')),
      );
    }
    setIsSubmittingReason(false);
  };

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  if (loading) return <ListSkeleton />;

  /*
   * A failed load and a task that genuinely does not exist used to render the
   * same bare "Not found" — so a dropped connection looked like an admin had
   * deleted the job out from under the worker, and there was no way to retry.
   */
  if (loadError) {
    return <ErrorState error={loadError} onRetry={() => { setLoading(true); loadAll().finally(() => setLoading(false)); }} />;
  }
  if (!issue) {
    return (
      <EmptyState
        icon="clipboard"
        title={t('worker.task.goneTitle')}
        message={t('worker.task.goneMessage')}
      />
    );
  }

  const { colors } = theme;
  const photoUri = getImageUrl(issue.before_photos?.[0], BASE_URL);
  const isActive = ['assigned', 'in_progress'].includes(issue.status);
  const canNavigate = hasTaskCoordinates(issue);
  const typeLabel = describeTaskType(issue);
  const hasActionBar = canNavigate || isActive;

  const metaRow = (icon, text) => (
    <View style={styles.metaRow}>
      <Icon name={icon} size={15} color={colors['ink-subtle']} />
      <Text style={[theme.type.body, styles.flex, { color: colors['ink-muted'] }]}>{text}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {photoUri && (
          <AppImage
            source={{ uri: photoUri }}
            style={[styles.photo, { borderRadius: theme.radius.lg }]}
            accessibilityLabel={t('worker.task.photoAccessibility', { description: issue.description || typeLabel })}
          />
        )}

        <Card style={styles.card}>
          <View style={styles.pills}>
            {issue.priority ? <PriorityPill priority={issue.priority} /> : null}
            {issue.is_blocked ? <Pill label={t('worker.shared.blocked')} tone="danger" /> : <StatusPill status={issue.status} />}
          </View>
          <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors['ink-subtle'] }]}>{typeLabel}</Text>
          <Text style={[theme.type.title, theme.fonts.extrabold, styles.title, { color: colors.ink }]}>
            {issue.description || typeLabel}
          </Text>
          {metaRow('pin', issue.address || t('worker.shared.locationUnknown'))}
          {metaRow('calendar', formatDateTime(issue.created_at, localeTag))}
          {issue.reporter_name ? metaRow('user', t('worker.task.reportedBy', { name: issue.reporter_name })) : null}
          {issue.is_blocked && issue.blocked_reason ? metaRow('ban', t('worker.task.blockedReason', { reason: issue.blocked_reason })) : null}
          {issue.admin_unblock_note ? (
            <View
              style={[styles.adminNote, { backgroundColor: colors['info-soft'], borderRadius: theme.radius.md }]}
              accessible
              accessibilityLabel={t('worker.task.unblockNoteAccessibility', { note: issue.admin_unblock_note })}
            >
              <Text style={[theme.type.caption, theme.fonts.bold, { color: colors['info-strong'] }]}>
                {t('worker.task.unblockNoteTitle')}
              </Text>
              <Text style={[theme.type.body, { color: colors.ink }]}>{issue.admin_unblock_note}</Text>
            </View>
          ) : null}
          <View style={styles.track}>
            <IssueTrack status={issue.status} hasLabels />
          </View>
        </Card>

        {issue.status === 'resolved' && (
          <View
            style={[styles.resolved, { backgroundColor: colors['success-soft'], borderRadius: theme.radius.lg }]}
            accessibilityRole="summary"
          >
            <Icon name="check-circle" size={22} color={colors.success} />
            <Text style={[theme.type.body, theme.fonts.semibold, { color: colors['success-strong'] }]}>
              {t('worker.task.resolvedBanner')}
            </Text>
          </View>
        )}

        {/* Task notes: internal comments, the worker's own and the admins' (block replies, rejection reasons). */}
        <Card style={styles.card}>
          <View style={styles.notesTitleRow}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]}>
              {t('worker.task.notesTitle')}
            </Text>
            <Pill label={t('worker.task.internal')} tone="warning" accessibilityLabel={t('worker.task.internalAccessibility')} />
          </View>

          {notes.length > 0 ? (
            notes.map((note, index) => (
              <View
                key={note.id}
                style={[styles.note, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}
              >
                <View style={styles.noteHeader}>
                  <View style={styles.noteAuthor}>
                    <Text style={[theme.type.label, { color: colors.ink }]}>{note.author?.name || t('worker.task.unknownAuthor')}</Text>
                    {ADMIN_ROLES.includes(note.author?.role) ? (
                      <Pill label={getRoleLabel(note.author.role, language)} tone="info" />
                    ) : null}
                  </View>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
                    {formatDateTime(note.created_at, localeTag)}
                  </Text>
                </View>
                <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{note.body}</Text>
              </View>
            ))
          ) : (
            <Text style={[theme.type.body, { color: colors['ink-subtle'] }]}>{t('worker.task.noNotes')}</Text>
          )}

          <TextField
            label={t('worker.task.addNoteLabel')}
            placeholder={t('worker.task.addNotePlaceholder')}
            value={noteInput}
            onChangeText={setNoteInput}
            multiline
            editable={!notesLoading}
          />
          <Button
            variant="secondary"
            icon="send"
            onPress={addNote}
            disabled={!noteInput.trim()}
            isLoading={notesLoading}
            loadingText={t('worker.task.addingNote')}
          >
            {t('worker.task.addNote')}
          </Button>
        </Card>
      </ScrollView>

      {hasActionBar && (
        <View
          style={[
            styles.actionBar,
            {
              paddingBottom: Math.max(insets.bottom, 12),
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ]}
        >
          {actionLoading ? (
            <ActivityIndicator style={styles.spinner} color={colors.primary} />
          ) : (
            <>
              <View style={styles.actionRow}>
                {canNavigate && (
                  <Button
                    variant="secondary"
                    icon="navigation"
                    style={styles.flex}
                    onPress={() => openTaskDirections(issue)}
                    accessibilityLabel={t('worker.task.navigateAccessibility')}
                  >
                    {t('worker.shared.navigate')}
                  </Button>
                )}
                {issue.status === 'assigned' && (
                  <Button icon="check" style={styles.grow} onPress={accept} accessibilityLabel={t('worker.task.acceptTask')}>
                    {t('worker.task.acceptTask')}
                  </Button>
                )}
                {issue.status === 'in_progress' && (
                  // A short label that fits a phone; the camera icon and the camera opening say "photo".
                  <Button icon="camera" style={styles.grow} onPress={resolve} accessibilityLabel={t('worker.task.resolveAccessibility')}>
                    {t('worker.task.resolve')}
                  </Button>
                )}
              </View>
              {isActive && (
                <View style={styles.actionRow}>
                  <Button variant="danger-soft" size="sm" style={styles.flex} onPress={reject}>
                    {t('worker.shared.reject')}
                  </Button>
                  <Button variant="secondary" size="sm" icon="ban" style={styles.flex} onPress={block}>
                    {t('worker.task.block')}
                  </Button>
                </View>
              )}
            </>
          )}
        </View>
      )}

      {/* Reason sheet for Reject / Block (cross-platform replacement for Alert.prompt) */}
      <Sheet
        isVisible={!!reasonModal}
        onClose={() => setReasonModal(null)}
        title={t(reasonModal === 'reject' ? 'worker.shared.rejectTask' : 'worker.task.blockTitle')}
        footer={
          <Button
            variant={reasonModal === 'reject' ? 'danger' : 'primary'}
            isFullWidth
            onPress={submitReason}
            disabled={!reasonText.trim()}
            isLoading={isSubmittingReason}
            loadingText={t('worker.task.sending')}
          >
            {t('common.actions.submit')}
          </Button>
        }
      >
        <TextField
          label={t(reasonModal === 'reject' ? 'worker.shared.rejectReasonLabel' : 'worker.task.blockReasonLabel')}
          hint={reasonModal === 'block' ? t('worker.task.blockReasonHint', { min: MIN_BLOCK_REASON_LENGTH }) : undefined}
          value={reasonText}
          onChangeText={(text) => {
            setReasonText(text);
            if (reasonError) setReasonError(null);
          }}
          placeholder={t('worker.shared.reasonPlaceholder')}
          multiline
          autoFocus
          error={reasonError}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  grow: { flex: 1.4 },
  content: { padding: 16, paddingBottom: 24, gap: 12 },
  photo: { width: '100%', height: 220 },
  card: { gap: 8 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  title: { letterSpacing: -0.4 },
  metaRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  track: { marginTop: 8 },
  resolved: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 },
  notesTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  note: { paddingVertical: 10, gap: 4 },
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  noteAuthor: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, flexWrap: 'wrap' },
  adminNote: { padding: 10, gap: 2, marginTop: 4 },
  actionBar: { paddingHorizontal: 16, paddingTop: 12, gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  actionRow: { flexDirection: 'row', gap: 10 },
  spinner: { marginVertical: 14 },
});

/**
 * What a reader can do once an issue is resolved.
 *
 * One main action here (principle 3): the reporter is asked how it
 * went. Everything for when it is not fixed (dispute, reopen, report the worker) sits behind
 * "Not fixed?" in a sheet, each with one line on what it does. Only the reporter may complain
 * about the worker (the backend refuses anyone else), so other readers see nothing here.
 */

import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import type { IconName } from '../../../components/ui/Icon';
import ListRow from '../../../components/ui/ListRow';
import { useTheme, withAlpha } from '../../../theme';
import DetailSection from './DetailSection';

const BACKDROP_ALPHA = 0.45;

interface ResolvedActionsProps {
  isReporter: boolean;
  canDispute: boolean;
  canAnswerSurvey: boolean;
  canReportWorker: boolean;
  isReopening: boolean;
  onDispute: () => void;
  onSurvey: () => void;
  onReportWorker: () => void;
  onReopen: () => void;
}

interface Option {
  key: string;
  icon: IconName;
  title: string;
  description: string;
  isDanger?: boolean;
  onPress: () => void;
}

export default function ResolvedActions({
  isReporter,
  canDispute,
  canAnswerSurvey,
  canReportWorker,
  isReopening,
  onDispute,
  onSurvey,
  onReportWorker,
  onReopen,
}: ResolvedActionsProps) {
  const theme = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // iOS cannot present the chosen action's sheet while this one is still closing, so there
  // the action runs once this sheet has gone (`onDismiss`, which only iOS calls).
  const chosenAfterClose = useRef<Option | null>(null);
  if (!isReporter && !canReportWorker) return null;

  const choose = (option: Option) => {
    setIsSheetOpen(false);
    if (Platform.OS === 'ios') chosenAfterClose.current = option;
    else option.onPress();
  };
  const runChosen = () => {
    chosenAfterClose.current?.onPress();
    chosenAfterClose.current = null;
  };

  const options: Option[] = [];
  if (isReporter && canDispute) {
    options.push({
      key: 'dispute',
      icon: 'alert-circle',
      title: t('issue.resolvedActions.disputeTitle'),
      description: t('issue.resolvedActions.disputeDescription'),
      onPress: onDispute,
    });
  }
  if (isReporter) {
    options.push({
      key: 'reopen',
      icon: 'refresh',
      title: isReopening ? t('issue.resolvedActions.reopening') : t('issue.resolvedActions.reopenTitle'),
      description: t('issue.resolvedActions.reopenDescription'),
      onPress: onReopen,
    });
  }
  if (canReportWorker) {
    options.push({
      key: 'worker',
      icon: 'user-x',
      title: t('issue.resolvedActions.reportWorker'),
      description: t('issue.resolvedActions.reportWorkerDescription'),
      isDanger: true,
      onPress: onReportWorker,
    });
  }

  return (
    <DetailSection title={isReporter ? t('issue.resolvedActions.question') : undefined}>
      <View style={styles.buttons}>
        {isReporter && canAnswerSurvey && (
          <Button onPress={onSurvey} isFullWidth>
            {t('issue.resolvedActions.survey')}
          </Button>
        )}
        <Button
          variant="secondary"
          isFullWidth
          // A sheet holding one choice is a wasted step: a lone option runs straight away.
          onPress={() => (options.length === 1 ? options[0].onPress() : setIsSheetOpen(true))}
          disabled={isReopening}
          isLoading={isReopening}
          loadingText={t('issue.resolvedActions.reopening')}
        >
          {isReporter ? t('issue.resolvedActions.notFixedOptions') : t('issue.resolvedActions.reportWorker')}
        </Button>
      </View>

      <Modal
        visible={isSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSheetOpen(false)}
        onDismiss={runChosen}
      >
        <View style={[styles.overlay, { backgroundColor: withAlpha(theme.colors.ink, BACKDROP_ALPHA) }]}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setIsSheetOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t('common.actions.close')}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors['surface-raised'],
                borderTopLeftRadius: theme.radius.xl + 4,
                borderTopRightRadius: theme.radius.xl + 4,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
              theme.elevation[3],
            ]}
            accessibilityViewIsModal
          >
            <View style={[styles.handle, { backgroundColor: theme.colors.border, borderRadius: theme.radius.full }]} />
            <Text style={[theme.type.title, styles.sheetTitle, { color: theme.colors.ink }]} accessibilityRole="header">
              {isReporter ? t('issue.resolvedActions.notFixed') : t('issue.resolvedActions.reportWorker')}
            </Text>
            <View style={[styles.options, { borderColor: theme.colors.border, borderRadius: theme.radius.lg }]}>
              {options.map((option, index) => (
                <ListRow
                  key={option.key}
                  title={option.title}
                  subtitle={option.description}
                  icon={option.icon}
                  iconTone={option.isDanger ? 'danger' : 'primary'}
                  isDestructive={option.isDanger}
                  hasDivider={index > 0}
                  onPress={() => choose(option)}
                  accessibilityLabel={t('issue.resolvedActions.optionA11y', { title: option.title, description: option.description })}
                />
              ))}
            </View>
            <Button variant="ghost" isFullWidth onPress={() => setIsSheetOpen(false)} style={styles.cancel}>
              {t('common.actions.cancel')}
            </Button>
          </View>
        </View>
      </Modal>
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: 10 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: { paddingHorizontal: 20, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 5, marginBottom: 12 },
  sheetTitle: { marginBottom: 12 },
  options: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cancel: { marginTop: 8 },
});

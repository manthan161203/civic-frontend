/**
 * What a reader can do once an issue is resolved.
 *
 * One primary action on the screen (Civic Clear principle 3): the reporter is asked how it
 * went. Everything for when it is not fixed (dispute, reopen, report the worker) sits behind
 * "Not fixed?" in a sheet, each with one line on what it does. Another citizen may only
 * report the worker.
 */

import { useRef, useState, type ComponentProps } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { useTheme, type Theme } from '../../../theme';
import DetailSection from './DetailSection';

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
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  isDanger?: boolean;
  onPress: () => void;
}

function OptionRow({ option, theme, onChosen }: { option: Option; theme: Theme; onChosen: (option: Option) => void }) {
  const color = option.isDanger ? theme.colors.danger : theme.colors.ink;
  return (
    <Pressable
      onPress={() => onChosen(option)}
      style={({ pressed }) => [styles.option, { borderBottomColor: theme.colors.divider }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${option.title}. ${option.description}`}
    >
      <Ionicons name={option.icon} size={22} color={option.isDanger ? theme.colors.danger : theme.colors.primary} />
      <View style={styles.optionText}>
        <Text style={[theme.type.label, { color }]}>{option.title}</Text>
        <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]}>{option.description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors['ink-subtle']} />
    </Pressable>
  );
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
      icon: 'alert-circle-outline',
      title: 'Dispute the fix',
      description: 'Tell an official what is still wrong. The issue reopens while they look.',
      onPress: onDispute,
    });
  }
  if (isReporter) {
    options.push({
      key: 'reopen',
      icon: 'refresh-outline',
      title: isReopening ? 'Reopening…' : 'Reopen it',
      description: 'Send it straight back to the queue for a worker.',
      onPress: onReopen,
    });
  }
  if (canReportWorker) {
    options.push({
      key: 'worker',
      icon: 'person-remove-outline',
      title: 'Report the worker',
      description: 'For conduct, not for the fix itself.',
      isDanger: true,
      onPress: onReportWorker,
    });
  }

  return (
    <DetailSection title={isReporter ? 'Is it fixed?' : undefined}>
      {isReporter && canAnswerSurvey && (
        <Pressable
          onPress={onSurvey}
          style={({ pressed }) => [
            styles.primary,
            { backgroundColor: theme.colors.primary, borderRadius: theme.radius.lg },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
        >
          <Text style={[theme.type.label, styles.bold, { color: theme.colors['on-primary'] }]}>
            Tell us how it went
          </Text>
        </Pressable>
      )}
      <Pressable
        // A sheet holding one choice is a wasted step: a lone option runs straight away.
        onPress={() => (options.length === 1 ? options[0].onPress() : setIsSheetOpen(true))}
        disabled={isReopening}
        style={({ pressed }) => [
          styles.secondary,
          { borderColor: theme.colors['border-strong'], borderRadius: theme.radius.lg },
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ busy: isReopening }}
      >
        <Text style={[theme.type.label, { color: theme.colors.ink }]}>
          {isReporter ? 'Not fixed? See your options' : 'Report the worker'}
        </Text>
      </Pressable>

      <Modal
        visible={isSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSheetOpen(false)}
        onDismiss={runChosen}
      >
        <View style={styles.overlay}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setIsSheetOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors['surface-raised'],
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
              },
            ]}
            accessibilityViewIsModal
          >
            <Text style={[theme.type.title, styles.sheetTitle, { color: theme.colors.ink }]} accessibilityRole="header">
              {isReporter ? 'Not fixed?' : 'Report the worker'}
            </Text>
            {options.map((option) => (
              <OptionRow key={option.key} option={option} theme={theme} onChosen={choose} />
            ))}
            <Pressable
              onPress={() => setIsSheetOpen(false)}
              style={styles.cancel}
              accessibilityRole="button"
            >
              <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  primary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  bold: { fontWeight: '700' },
  pressed: { opacity: 0.75 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { padding: 20, paddingBottom: 28 },
  sheetTitle: { marginBottom: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: { flex: 1, gap: 2 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});

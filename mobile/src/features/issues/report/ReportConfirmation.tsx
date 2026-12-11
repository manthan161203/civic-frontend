/**
 * After sending: a reference number and what happens next (GOV.UK confirmation page), or,
 * offline, that the report waits on the phone. The result is announced to screen readers.
 */

import { useEffect } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import IconTile from '../../../components/ui/IconTile';
import { useTheme } from '../../../theme';

/** The short id officials and notifications use ("Issue #1A2B3C4D"). */
const REFERENCE_LENGTH = 8;

export type ReportOutcome = { kind: 'reported'; issueId: string } | { kind: 'saved_offline' };

interface ReportConfirmationProps {
  outcome: ReportOutcome;
  onOpenReport: (issueId: string) => void;
  onReportAnother: () => void;
  onGoHome: () => void;
}

const NEXT_STEP_KEYS = [
  'issue.confirmation.nextOfficial',
  'issue.confirmation.nextNotifications',
  'issue.confirmation.nextRate',
] as const;

export default function ReportConfirmation({ outcome, onOpenReport, onReportAnother, onGoHome }: ReportConfirmationProps) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const isReported = outcome.kind === 'reported';
  const reference = isReported ? outcome.issueId.slice(0, REFERENCE_LENGTH).toUpperCase() : null;
  const heading = isReported ? t('issue.confirmation.sent') : t('issue.confirmation.savedOffline');

  // Screen readers hear the result, not just the tap on the button that sent it.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(reference ? t('issue.confirmation.announce', { heading, reference }) : heading);
  }, [heading, reference, t]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
    >
      <View style={styles.hero}>
        <IconTile icon={isReported ? 'check-circle' : 'cloud-off'} tone={isReported ? 'success' : 'warning'} size={80} />
        <Text
          style={[theme.type.display, theme.fonts.extrabold, styles.center, { color: colors.ink }]}
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
        >
          {heading}
        </Text>
        {reference ? (
          <>
            <Text style={[theme.type.body, styles.center, { color: colors['ink-muted'] }]}>{t('issue.confirmation.referenceIs')}</Text>
            <View style={[styles.reference, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.full }]}>
              <Text style={[theme.type.title, theme.fonts.extrabold, styles.referenceText, { color: colors.primary }]}>
                #{reference}
              </Text>
            </View>
          </>
        ) : (
          <Text style={[theme.type.body, styles.center, { color: colors['ink-muted'] }]}>
            {t('issue.confirmation.offlineBody')}
          </Text>
        )}
      </View>

      {isReported && (
        <Card>
          <Text style={[theme.type.heading, theme.fonts.bold, { color: colors.ink }]} accessibilityRole="header">
            {t('issue.confirmation.nextTitle')}
          </Text>
          <View style={styles.next}>
            {NEXT_STEP_KEYS.map((stepKey, index) => (
              <View key={stepKey} style={styles.nextRow}>
                <View style={[styles.number, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.full }]}>
                  <Text style={[theme.type.caption, theme.fonts.extrabold, { color: colors.primary }]}>{index + 1}</Text>
                </View>
                <Text style={[theme.type.body, styles.flex, { color: colors.ink }]}>{t(stepKey)}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      <View style={styles.actions}>
        {isReported && (
          <Button size="lg" trailingIcon="arrow-right" onPress={() => onOpenReport(outcome.issueId)}>
            {t('issue.confirmation.follow')}
          </Button>
        )}
        <Button size="lg" variant="secondary" onPress={isReported ? onReportAnother : onGoHome}>
          {isReported ? t('issue.confirmation.reportAnother') : t('issue.confirmation.backHome')}
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, paddingHorizontal: 20, gap: 20 },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 12 },
  center: { textAlign: 'center' },
  reference: { paddingHorizontal: 18, paddingVertical: 6 },
  referenceText: { letterSpacing: 1 },
  next: { gap: 12, marginTop: 12 },
  nextRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  number: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  actions: { gap: 12 },
});

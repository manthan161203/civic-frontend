import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getIssueTypeLabel, humanise } from '@civic/domain';

import { useLanguage, useT } from '../i18n';
import { useTheme } from '../theme';
import IconTile from './ui/IconTile';
import Pill from './ui/Pill';

/*
 * What the AI made of an issue's photos: the predicted type and severity when it was reported,
 * and whether the after-photo shows it fixed. Each widget renders nothing when the backend sent
 * none of its fields. Tones name the meaning (danger, warning, success); the words say it too.
 */

const SEVERITY_TONES = { high: 'danger', medium: 'warning', low: 'success' };
const QUALITY_TONES = { good: 'success', partial: 'warning', poor: 'danger' };
const HIGH_CONFIDENCE_PERCENT = 80;
const SEVERITY_KEYS = {
  high: 'components.aiInsight.severityLevels.high',
  medium: 'components.aiInsight.severityLevels.medium',
  low: 'components.aiInsight.severityLevels.low',
};
const QUALITY_KEYS = {
  good: 'components.aiInsight.qualityLevels.good',
  partial: 'components.aiInsight.qualityLevels.partial',
  poor: 'components.aiInsight.qualityLevels.poor',
};
const FAIR_CONFIDENCE_PERCENT = 60;

function WidgetCard({ title, icon, tone, children }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.widget,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
      ]}
    >
      <View style={styles.titleRow}>
        <IconTile icon={icon} tone={tone} size={32} />
        <Text style={[theme.type.label, theme.fonts.bold, { color: theme.colors.ink }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function Row({ label, children }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[theme.type.label, theme.fonts.medium, { color: theme.colors['ink-muted'] }]}>{label}</Text>
      {children}
    </View>
  );
}

function Note({ label, text }) {
  const theme = useTheme();
  return (
    <View style={styles.note}>
      <Text style={[theme.type.label, theme.fonts.medium, { color: theme.colors['ink-muted'] }]}>{label}</Text>
      <View style={[styles.noteBox, { backgroundColor: theme.colors['surface-alt'], borderRadius: theme.radius.sm }]}>
        <Text style={[theme.type.label, theme.fonts.regular, { color: theme.colors.ink }]}>{text}</Text>
      </View>
    </View>
  );
}

/** A level word from the AI in the reader's language; one this version does not know, made readable. */
function translateLevel(t, keys, value) {
  return keys[value] ? t(keys[value]) : humanise(value);
}

export function AIClassificationWidget({ issue }) {
  const theme = useTheme();
  const t = useT();
  const language = useLanguage();
  if (!issue.ai_issue_type && !issue.ai_confidence && !issue.ai_suggested_description) {
    return null;
  }

  const confidencePercent = issue.ai_confidence ? Math.round(issue.ai_confidence * 100) : 0;
  const confidenceTone =
    confidencePercent > HIGH_CONFIDENCE_PERCENT ? 'success' : confidencePercent > FAIR_CONFIDENCE_PERCENT ? 'warning' : 'danger';

  return (
    <WidgetCard title={t('components.aiInsight.classificationTitle')} icon="sparkles" tone="accent">
      {issue.ai_issue_type && (
        <Row label={t('components.aiInsight.predictedType')}>
          <Text style={[theme.type.label, theme.fonts.semibold, { color: theme.colors.primary }]}>
            {getIssueTypeLabel(issue.ai_issue_type, language)}
          </Text>
        </Row>
      )}

      {issue.ai_severity && (
        <Row label={t('components.aiInsight.severity')}>
          <Pill label={translateLevel(t, SEVERITY_KEYS, issue.ai_severity)} tone={SEVERITY_TONES[issue.ai_severity] ?? 'neutral'} />
        </Row>
      )}

      {issue.ai_confidence !== null && issue.ai_confidence !== undefined && (
        <Row label={t('components.aiInsight.confidence')}>
          <View
            style={styles.confidence}
            accessible
            accessibilityLabel={t('components.aiInsight.confidenceAccessibility', { percent: confidencePercent })}
          >
            <View style={[styles.bar, { backgroundColor: theme.colors.border, borderRadius: theme.radius.full }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${confidencePercent}%`, backgroundColor: theme.colors[confidenceTone], borderRadius: theme.radius.full },
                ]}
              />
            </View>
            <Text style={[theme.type.label, theme.fonts.bold, styles.percent, { color: theme.colors[`${confidenceTone}-strong`] }]}>
              {confidencePercent}%
            </Text>
          </View>
        </Row>
      )}

      {issue.ai_suggested_description && <Note label={t('components.aiInsight.summary')} text={issue.ai_suggested_description} />}
    </WidgetCard>
  );
}

const FINISHED_STATUSES = ['resolved', 'closed'];

/**
 * The citizen's one line about the after-photo check. Citizens never see the raw quality word or
 * the AI's notes: those are for the staff who act on them, and next to the "Resolved" chip they
 * read as a contradiction. Only the reporter can rate or reopen, so only they are told they can.
 */
function buildCitizenPhotoCheckMessage(t, isPhotoClear, isReporter) {
  if (isPhotoClear) return t('components.aiInsight.photoCheckClear');
  return isReporter ? t('components.aiInsight.photoCheckUnclearReporter') : t('components.aiInsight.photoCheckUnclear');
}

/**
 * The AI's check of the after-photo. Nothing shows until the check has run (`ai_is_resolved` is
 * null until then). Citizens see one plain sentence once the issue is resolved; workers and
 * admins see the verdict, the quality and the AI's notes.
 */
export function AIResolutionWidget({ issue, isStaff = false, isReporter = false }) {
  const theme = useTheme();
  const t = useT();
  if (issue.ai_is_resolved === null || issue.ai_is_resolved === undefined) return null;
  const isPhotoClear = issue.ai_is_resolved && issue.ai_resolution_quality !== 'poor';

  if (!isStaff) {
    if (!FINISHED_STATUSES.includes(issue.status)) return null;
    return (
      <WidgetCard title={t('components.aiInsight.photoCheckTitle')} icon="badge-check" tone={isPhotoClear ? 'success' : 'warning'}>
        <Text style={[theme.type.label, theme.fonts.regular, { color: theme.colors.ink }]}>
          {buildCitizenPhotoCheckMessage(t, isPhotoClear, isReporter)}
        </Text>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard
      title={t('components.aiInsight.resolutionTitle')}
      icon="badge-check"
      tone={QUALITY_TONES[issue.ai_resolution_quality] ?? 'info'}
    >
      <Row label={t('components.aiInsight.afterPhoto')}>
        <Text
          style={[
            theme.type.label,
            theme.fonts.semibold,
            { color: issue.ai_is_resolved ? theme.colors.success : theme.colors.danger },
          ]}
        >
          {issue.ai_is_resolved ? t('components.aiInsight.showsFix') : t('components.aiInsight.noFix')}
        </Text>
      </Row>

      {issue.ai_resolution_quality && (
        <Row label={t('components.aiInsight.quality')}>
          <Pill label={translateLevel(t, QUALITY_KEYS, issue.ai_resolution_quality)} tone={QUALITY_TONES[issue.ai_resolution_quality] ?? 'neutral'} />
        </Row>
      )}

      {issue.ai_resolution_notes && <Note label={t('components.aiInsight.assessment')} text={issue.ai_resolution_notes} />}
    </WidgetCard>
  );
}

const styles = StyleSheet.create({
  widget: { borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10, marginBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 28 },
  confidence: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, maxWidth: 200 },
  bar: { flex: 1, height: 8, overflow: 'hidden' },
  fill: { height: '100%' },
  percent: { minWidth: 40, textAlign: 'right' },
  note: { gap: 6 },
  noteBox: { paddingHorizontal: 12, paddingVertical: 10 },
});

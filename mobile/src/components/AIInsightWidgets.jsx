import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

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

export function AIClassificationWidget({ issue }) {
  const theme = useTheme();
  if (!issue.ai_issue_type && !issue.ai_confidence && !issue.ai_suggested_description) {
    return null;
  }

  const confidencePercent = issue.ai_confidence ? Math.round(issue.ai_confidence * 100) : 0;
  const confidenceTone =
    confidencePercent > HIGH_CONFIDENCE_PERCENT ? 'success' : confidencePercent > FAIR_CONFIDENCE_PERCENT ? 'warning' : 'danger';

  return (
    <WidgetCard title="AI classification" icon="sparkles" tone="accent">
      {issue.ai_issue_type && (
        <Row label="Predicted type">
          <Text style={[theme.type.label, theme.fonts.semibold, { color: theme.colors.primary }]}>{issue.ai_issue_type}</Text>
        </Row>
      )}

      {issue.ai_severity && (
        <Row label="Severity">
          <Pill label={issue.ai_severity} tone={SEVERITY_TONES[issue.ai_severity] ?? 'neutral'} />
        </Row>
      )}

      {issue.ai_confidence !== null && issue.ai_confidence !== undefined && (
        <Row label="Confidence">
          <View style={styles.confidence} accessible accessibilityLabel={`Confidence ${confidencePercent} percent`}>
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

      {issue.ai_suggested_description && <Note label="AI summary" text={issue.ai_suggested_description} />}
    </WidgetCard>
  );
}

const FINISHED_STATUSES = ['resolved', 'closed'];

/**
 * The citizen's one line about the after-photo check. Citizens never see the raw quality word or
 * the AI's notes: those are for the staff who act on them, and next to the "Resolved" chip they
 * read as a contradiction. Only the reporter can rate or reopen, so only they are told they can.
 */
function buildCitizenPhotoCheckMessage(isPhotoClear, isReporter) {
  if (isPhotoClear) return 'Photo check: the after-photo shows the fix.';
  const base = 'Photo check: the after-photo may not show the fix clearly.';
  return isReporter ? `${base} You can rate the fix or reopen it.` : base;
}

/**
 * The AI's check of the after-photo. Nothing shows until the check has run (`ai_is_resolved` is
 * null until then). Citizens see one plain sentence once the issue is resolved; workers and
 * admins see the verdict, the quality and the AI's notes.
 */
export function AIResolutionWidget({ issue, isStaff = false, isReporter = false }) {
  const theme = useTheme();
  if (issue.ai_is_resolved === null || issue.ai_is_resolved === undefined) return null;
  const isPhotoClear = issue.ai_is_resolved && issue.ai_resolution_quality !== 'poor';

  if (!isStaff) {
    if (!FINISHED_STATUSES.includes(issue.status)) return null;
    return (
      <WidgetCard title="Photo check" icon="badge-check" tone={isPhotoClear ? 'success' : 'warning'}>
        <Text style={[theme.type.label, theme.fonts.regular, { color: theme.colors.ink }]}>
          {buildCitizenPhotoCheckMessage(isPhotoClear, isReporter)}
        </Text>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard
      title="Resolution check"
      icon="badge-check"
      tone={QUALITY_TONES[issue.ai_resolution_quality] ?? 'info'}
    >
      <Row label="After-photo">
        <Text
          style={[
            theme.type.label,
            theme.fonts.semibold,
            { color: issue.ai_is_resolved ? theme.colors.success : theme.colors.danger },
          ]}
        >
          {issue.ai_is_resolved ? 'Shows the fix' : 'Does not show the fix'}
        </Text>
      </Row>

      {issue.ai_resolution_quality && (
        <Row label="Quality">
          <Pill label={issue.ai_resolution_quality} tone={QUALITY_TONES[issue.ai_resolution_quality] ?? 'neutral'} />
        </Row>
      )}

      {issue.ai_resolution_notes && <Note label="AI assessment" text={issue.ai_resolution_notes} />}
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

/**
 * What is wrong, typed or spoken.
 *
 * A voice note is recorded on the phone (expo-audio) and transcribed by the backend
 * (/api/v1/ai/transcriptions, Gemini) in English, Hindi or Gujarati. The text is added to
 * whatever is already typed and can be corrected by hand; nothing is filed until the citizen
 * submits.
 *
 * The voice note and its language sit above the text box, and the box is kept short (it grows
 * as text comes in), so the control is on screen above the Back / Next bar without scrolling.
 */

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import Button from '../../../components/ui/Button';

import { notify } from '../../../lib/notify';
import { haptics } from '../../../lib/haptics';
import { APP_LANGUAGES } from '@civic/domain';
import { useLanguage, useT } from '../../../i18n';
import type { SpokenLanguage } from '../../ai/transcription.api';
import { MAX_VOICE_NOTE_SECONDS, useVoiceNote } from '../../ai/useVoiceNote';
import { useTheme, type Theme } from '../../../theme';
import { useReportStyles } from './reportForm.styles';

interface DescriptionFieldProps {
  description: string;
  onChange: (description: string) => void;
  /** Shown under the field, and the field outlined, until the text is filled in. */
  error?: string;
}

export default function DescriptionField({ description, onChange, error }: DescriptionFieldProps) {
  const theme = useTheme();
  const t = useT();
  const reportStyles = useReportStyles();
  const styles = useMemo(() => createStyles(theme), [theme]);
  // Most people speak the language they read the app in.
  const appLanguage = useLanguage();
  const [language, setLanguage] = useState<SpokenLanguage>(appLanguage);
  const voiceNote = useVoiceNote({
    language,
    onText: (text) => {
      haptics.success();
      onChange(description.trim() ? `${description.trim()} ${text}` : text);
    },
    onError: (message) => notify.error(message),
  });
  const isRecording = voiceNote.phase === 'recording';
  const isTranscribing = voiceNote.phase === 'transcribing';

  const toggle = () => {
    haptics.tap();
    if (isRecording) {
      void voiceNote.stopAndTranscribe();
    } else {
      void voiceNote.start();
    }
  };

  return (
    <View style={reportStyles.section}>
      <Text style={reportStyles.question} nativeID="description-label">
        {t('issue.report.descriptionQuestion')}
      </Text>

      <View style={styles.voiceRow}>
        <Button
          size="sm"
          variant={isRecording ? 'danger' : 'dark'}
          icon={isRecording ? 'square' : 'mic'}
          onPress={toggle}
          isLoading={isTranscribing}
          loadingText={t('issue.report.transcribing')}
          accessibilityLabel={isRecording ? t('issue.report.voiceStopA11y') : t('issue.report.voiceRecordA11y')}
        >
          {isRecording
            ? t('issue.report.voiceStop', { elapsed: voiceNote.elapsedSeconds, max: MAX_VOICE_NOTE_SECONDS })
            : t('issue.report.voiceNote')}
        </Button>
        <View style={styles.languages} accessibilityRole="radiogroup" accessibilityLabel={t('issue.report.voiceLanguageA11y')}>
          {APP_LANGUAGES.map(({ code, nativeName: label }) => {
            const isChosen = code === language;
            return (
              <Pressable
                key={code}
                onPress={() => {
                  haptics.selection();
                  setLanguage(code);
                }}
                disabled={isRecording || isTranscribing}
                hitSlop={4}
                style={[styles.language, isChosen && styles.languageSelected]}
                accessibilityRole="radio"
                accessibilityState={{ checked: isChosen }}
              >
                <Text style={[styles.languageText, isChosen && styles.languageTextSelected]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TextInput
        style={[styles.textArea, error ? reportStyles.inputInvalid : null]}
        placeholder={t('issue.report.descriptionPlaceholder')}
        placeholderTextColor={theme.colors['ink-subtle']}
        accessibilityLabel={t('issue.report.reviewDescription')}
        accessibilityLabelledBy="description-label"
        multiline
        numberOfLines={3}
        value={description}
        onChangeText={onChange}
        textAlignVertical="top"
        maxLength={2000}
      />
      {error ? (
        <Text style={reportStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function createStyles({ colors, radius, space, type, fonts }: Theme) {
  return StyleSheet.create({
    voiceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], marginTop: space[2] },
    languages: { flexDirection: 'row', gap: space[1] },
    language: {
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: space[3],
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    languageSelected: { backgroundColor: colors['primary-soft'], borderColor: colors.primary },
    languageText: { ...type.caption, ...fonts.semibold, color: colors['ink-muted'] },
    languageTextSelected: { color: colors.primary },
    textArea: {
      ...type.body,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: space[3],
      color: colors.ink,
      backgroundColor: colors['surface-alt'],
      minHeight: 84,
      marginTop: space[2],
    },
  });
}

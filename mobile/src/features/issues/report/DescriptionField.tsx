/**
 * What is wrong, typed or spoken.
 *
 * A voice note is recorded on the phone (expo-audio) and transcribed by the backend
 * (/api/v1/ai/transcriptions, Gemini) in English, Hindi or Gujarati. The text is added to
 * whatever is already typed and can be corrected by hand; nothing is filed until the citizen
 * submits.
 */

import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { notify } from '../../../lib/notify';
import { haptics } from '../../../lib/haptics';
import { SPOKEN_LANGUAGES, type SpokenLanguage } from '../../ai/transcription.api';
import { MAX_VOICE_NOTE_SECONDS, useVoiceNote } from '../../ai/useVoiceNote';
import { useTheme, type Theme } from '../../../theme';
import { reportStyles } from './issueReport.styles';

interface DescriptionFieldProps {
  description: string;
  onChange: (description: string) => void;
}

export default function DescriptionField({ description, onChange }: DescriptionFieldProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [language, setLanguage] = useState<SpokenLanguage>('en');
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
      <View style={styles.header}>
        <Text style={reportStyles.sectionTitle}>Description *</Text>
        <Pressable
          onPress={toggle}
          disabled={isTranscribing}
          style={[styles.micButton, isRecording && styles.micButtonActive]}
          accessibilityRole="button"
          accessibilityLabel={isRecording ? 'Stop and transcribe the voice note' : 'Record a voice note'}
          accessibilityState={{ busy: isTranscribing }}
        >
          {isTranscribing ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={isRecording ? theme.colors['on-solid'] : theme.colors.primary} strokeWidth={2}>
              {isRecording ? (
                <Rect x="6" y="6" width="12" height="12" rx="2" />
              ) : (
                <>
                  <Path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                  <Path d="M19 10v2a7 7 0 01-14 0v-2" />
                  <Line x1="12" y1="19" x2="12" y2="23" />
                </>
              )}
            </Svg>
          )}
          <Text style={[styles.micText, isRecording && styles.micTextActive]}>
            {isTranscribing
              ? 'Transcribing…'
              : isRecording
                ? `Stop · ${voiceNote.elapsedSeconds}s / ${MAX_VOICE_NOTE_SECONDS}s`
                : 'Speak'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.languages} accessibilityRole="radiogroup" accessibilityLabel="Language you will speak">
        {SPOKEN_LANGUAGES.map(({ code, label }) => {
          const isChosen = code === language;
          return (
            <Pressable
              key={code}
              onPress={() => {
                haptics.selection();
                setLanguage(code);
              }}
              disabled={isRecording || isTranscribing}
              style={[styles.language, isChosen && styles.languageSelected]}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen }}
            >
              <Text style={[styles.languageText, isChosen && styles.languageTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        style={styles.textArea}
        placeholder="Describe the issue in detail, or tap Speak…"
        multiline
        numberOfLines={4}
        value={description}
        onChangeText={onChange}
        textAlignVertical="top"
      />
    </View>
  );
}

function createStyles({ colors, radius, space, type }: Theme) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[2] },
    micButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space[1],
      minHeight: 40,
      paddingHorizontal: space[3],
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors['primary-soft'],
      backgroundColor: colors['primary-soft'],
    },
    micButtonActive: { backgroundColor: colors.danger, borderColor: colors.danger },
    micText: { ...type.caption, fontWeight: '700', color: colors.primary },
    micTextActive: { color: colors['on-solid'] },
    languages: { flexDirection: 'row', gap: space[1], marginBottom: space[2] },
    language: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: space[3],
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    languageSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    languageText: { ...type.caption, fontWeight: '600', color: colors['ink-muted'] },
    languageTextSelected: { color: colors['on-primary'] },
    textArea: {
      ...type.body,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: space[3],
      color: colors.ink,
      minHeight: 100,
    },
  });
}

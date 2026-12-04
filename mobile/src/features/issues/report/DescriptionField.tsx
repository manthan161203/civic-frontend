/**
 * What is wrong, typed or dictated.
 *
 * Dictation is on-device speech recognition: it needs no API key and works
 * with no connection, which is exactly when people report a flooded underpass
 * or a dark stairwell. Results write straight into the field, so the text can
 * be corrected by hand at any point.
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { notify } from '../../../lib/notify';
import { VOICE_LANGUAGES, useVoiceToText } from '../../../utils/voiceToText';
import { reportStyles } from './issueReport.styles';

const DEFAULT_VOICE_LANGUAGE = 'en-IN';

interface DescriptionFieldProps {
  description: string;
  onChange: (description: string) => void;
}

export default function DescriptionField({ description, onChange }: DescriptionFieldProps) {
  const [voiceLanguage, setVoiceLanguage] = useState(DEFAULT_VOICE_LANGUAGE);
  const { isListening, startListening, stopListening } = useVoiceToText({
    language: voiceLanguage,
    onResult: (text: string) => {
      if (text) onChange(text);
    },
    onError: () => notify.error('Could not hear that — please try again, or type it instead.'),
  });

  return (
    <View style={reportStyles.section}>
      <View style={styles.header}>
        <Text style={reportStyles.sectionTitle}>Description *</Text>
        <TouchableOpacity
          onPress={isListening ? stopListening : startListening}
          style={[styles.micButton, isListening && styles.micButtonActive]}
          accessibilityLabel={isListening ? 'Stop dictation' : 'Dictate description'}
          accessibilityRole="button"
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={isListening ? '#fff' : '#1a56db'} strokeWidth={2}>
            <Path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
            <Path d="M19 10v2a7 7 0 01-14 0v-2" />
            <Line x1="12" y1="19" x2="12" y2="23" />
          </Svg>
          <Text style={[styles.micText, isListening && styles.micTextActive]}>{isListening ? 'Listening…' : 'Speak'}</Text>
        </TouchableOpacity>
      </View>

      {/* The language only matters while dictating. */}
      {isListening && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.languages}>
          {Object.entries(VOICE_LANGUAGES as Record<string, string>).map(([label, code]) => (
            <TouchableOpacity
              key={code}
              onPress={() => setVoiceLanguage(code)}
              style={[styles.language, voiceLanguage === code && styles.languageSelected]}
            >
              <Text style={[styles.languageText, voiceLanguage === code && styles.languageTextSelected]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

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

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    backgroundColor: '#eef2ff',
  },
  micButtonActive: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  micText: { fontSize: 12, fontWeight: '700', color: '#1a56db' },
  micTextActive: { color: '#fff' },
  languages: { marginBottom: 8 },
  language: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  languageSelected: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  languageText: { fontSize: 11, fontWeight: '600', color: '#4b5563' },
  languageTextSelected: { color: '#fff' },
  textArea: {
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 100,
  },
});

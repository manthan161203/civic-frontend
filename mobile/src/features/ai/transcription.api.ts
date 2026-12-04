/** `/api/v1/ai/transcriptions`: a voice note to text, on Gemini. Resolves to the payload. */

import type { TranscriptionResponse } from '@civic/api-types';
import { Platform } from 'react-native';

import { post } from '../../api/client';

/** The languages the backend transcribes: English, Hindi, Gujarati. */
export type SpokenLanguage = 'en' | 'hi' | 'gu';

export const SPOKEN_LANGUAGES: readonly { code: SpokenLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'gu', label: 'ગુજરાતી' },
];

const NATIVE_FILE_NAME = 'voice-note.m4a';
const NATIVE_FILE_TYPE = 'audio/mp4';
const WEB_FILE_NAME = 'voice-note.webm';
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

/**
 * The multipart body. React Native's FormData reads a `{ uri, name, type }` file itself; a
 * browser's would send "[object Object]", so on web the recording is fetched into a Blob.
 * The backend reads the format from the bytes, so the name and type are only labels.
 */
async function buildAudioForm(recordingUri: string, language: SpokenLanguage): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(recordingUri)).blob();
    form.append('audio', blob, WEB_FILE_NAME);
  } else {
    form.append('audio', {
      uri: recordingUri,
      name: NATIVE_FILE_NAME,
      type: NATIVE_FILE_TYPE,
    } as unknown as Blob);
  }
  form.append('language', language);
  return form;
}

export const transcriptionApi = {
  transcribe: async (recordingUri: string, language: SpokenLanguage) =>
    post<TranscriptionResponse>(
      '/api/v1/ai/transcriptions',
      await buildAudioForm(recordingUri, language),
      multipart,
    ),
};

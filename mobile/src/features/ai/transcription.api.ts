/** `/api/v1/ai/transcriptions`: a voice note to text, on Gemini. Resolves to the payload. */

import type { TranscriptionResponse } from '@civic/api-types';
import type { AppLanguage } from '@civic/domain';
import { Platform } from 'react-native';

import { post } from '../../api/client';

/** The backend transcribes the app's own languages (APP_LANGUAGES in @civic/domain). */
export type SpokenLanguage = AppLanguage;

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

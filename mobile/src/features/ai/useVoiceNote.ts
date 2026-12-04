import { toApiError } from '@civic/api-client';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';

import { logger } from '../../utils/logger';
import { transcriptionApi, type SpokenLanguage } from './transcription.api';

/** A voice note stops on its own after this; longer is costlier and rarely clearer. */
export const MAX_VOICE_NOTE_SECONDS = 60;

export type VoiceNotePhase = 'idle' | 'recording' | 'transcribing';

/** What to tell the user when a voice note fails, in plain words. */
export function describeVoiceNoteError(error: unknown): string {
  const apiError = toApiError(error);
  if (apiError.kind === 'rateLimited') {
    return "You've used today's voice notes. Please type the description.";
  }
  if (apiError.kind === 'validation') {
    return 'That was too short to hear. Hold the button a little longer, or type it.';
  }
  if (apiError.kind === 'network' || apiError.kind === 'timeout') {
    return 'No connection, so the voice note could not be sent. Please type it.';
  }
  return 'Voice typing is unavailable right now. Please type the description.';
}

/**
 * Record a voice note, send it to /api/v1/ai/transcriptions, and hand back the text. Works in
 * Expo Go and on web (expo-audio). ``onText`` gets the transcript; ``onError`` a message.
 */
export function useVoiceNote({
  language,
  onText,
  onError,
}: {
  language: SpokenLanguage;
  onText: (text: string) => void;
  onError: (message: string) => void;
}) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const phase: VoiceNotePhase = isTranscribing
    ? 'transcribing'
    : recorderState.isRecording
      ? 'recording'
      : 'idle';

  const start = async () => {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      onError('Microphone access is off. Allow it in Settings, or type the description.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record({ forDuration: MAX_VOICE_NOTE_SECONDS });
    } catch (error) {
      logger.warn('VoiceNote', 'Recording could not start', error);
      onError('The microphone could not start. Please type the description.');
    }
  };

  const transcribe = async () => {
    const recordingUri = recorder.uri;
    if (!recordingUri) {
      onError('Nothing was recorded. Please try again, or type it.');
      return;
    }
    setIsTranscribing(true);
    try {
      const { text } = await transcriptionApi.transcribe(recordingUri, language);
      if (text.trim()) {
        onText(text.trim());
      } else {
        onError('No speech was heard. Please try again closer to the phone.');
      }
    } catch (error) {
      onError(describeVoiceNoteError(error));
    } finally {
      setIsTranscribing(false);
    }
  };

  // A note that reaches MAX_VOICE_NOTE_SECONDS stops by itself; send it rather than drop it.
  const isStoppingRef = useRef(false);
  const wasRecordingRef = useRef(false);
  useEffect(() => {
    if (wasRecordingRef.current && !recorderState.isRecording && !isStoppingRef.current) {
      void transcribe();
    }
    wasRecordingRef.current = recorderState.isRecording;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on the recording edge only
  }, [recorderState.isRecording]);

  const stopAndTranscribe = async () => {
    isStoppingRef.current = true;
    try {
      await recorder.stop();
    } catch (error) {
      logger.warn('VoiceNote', 'Recording could not stop cleanly', error);
    }
    await transcribe();
    isStoppingRef.current = false;
  };

  return {
    phase,
    elapsedSeconds: Math.floor((recorderState.durationMillis ?? 0) / 1000),
    start,
    stopAndTranscribe,
  };
}

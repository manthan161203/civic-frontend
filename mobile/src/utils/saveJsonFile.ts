/**
 * Saves JSON as a file the user keeps. On a phone the file is written to the app's cache and the
 * share sheet opens, where it can be saved to Files or Drive or sent on. The web build uses
 * `saveJsonFile.web.ts`, a plain download.
 */

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const JSON_TYPE = 'application/json';

/** Resolves once the share sheet closes; rejects when the file cannot be written or shared. */
export async function saveJsonFile(fileName: string, contents: unknown, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(JSON.stringify(contents, null, 2));
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, { mimeType: JSON_TYPE, dialogTitle, UTI: 'public.json' });
}

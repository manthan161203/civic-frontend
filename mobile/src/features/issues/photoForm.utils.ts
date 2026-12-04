/**
 * The multipart body for `POST /api/v1/issues/{id}/photos`: every photo under
 * the `photos` field.
 *
 * React Native's FormData takes `{ uri, name, type }` and reads the file
 * itself. A browser's does not: it would send the text "[object Object]", so on
 * web each photo is fetched into a Blob first.
 */

import { Platform } from 'react-native';

export interface LocalPhoto {
  uri: string;
  name?: string;
  type?: string;
}

const DEFAULT_NAME = 'photo.jpg';
const DEFAULT_TYPE = 'image/jpeg';

export async function buildPhotoForm(photos: LocalPhoto[]): Promise<FormData> {
  const form = new FormData();
  for (const photo of photos) {
    const name = photo.name ?? DEFAULT_NAME;
    if (Platform.OS === 'web') {
      const blob = await (await fetch(photo.uri)).blob();
      form.append('photos', blob, name);
    } else {
      // React Native's FormData accepts a file descriptor in place of a Blob.
      form.append('photos', { uri: photo.uri, name, type: photo.type ?? DEFAULT_TYPE } as unknown as Blob);
    }
  }
  return form;
}

/**
 * Photos in a multipart body: every photo under `photos` for `POST /api/v1/issues/{id}/photos`
 * (`buildPhotoForm`), or one photo under any field (`appendPhoto`: `file` for the profile photo,
 * `after_photo` for a worker's resolve).
 *
 * React Native's FormData takes `{ uri, name, type }` and reads the file
 * itself. A browser's does not: it would send the text "[object Object]", so on
 * web each photo is fetched into a Blob first. The server checks both the file
 * name's extension and the content type, so both are always set.
 */

import { Platform } from 'react-native';

export interface LocalPhoto {
  uri: string;
  name?: string;
  type?: string;
}

const DEFAULT_TYPE = 'image/jpeg';
const EXTENSION_BY_TYPE: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Adds one photo to `form` under `field`, as a real file on web too. */
export async function appendPhoto(form: FormData, field: string, photo: LocalPhoto): Promise<void> {
  if (Platform.OS === 'web') {
    const fetched = await (await fetch(photo.uri)).blob();
    // A blob: or data: URL can come back without an image type, which the server refuses.
    const type = EXTENSION_BY_TYPE[fetched.type] ? fetched.type : (photo.type ?? DEFAULT_TYPE);
    const blob = fetched.type === type ? fetched : new Blob([fetched], { type });
    form.append(field, blob, photo.name ?? `photo.${EXTENSION_BY_TYPE[type] ?? 'jpg'}`);
    return;
  }
  const type = photo.type ?? DEFAULT_TYPE;
  // React Native's FormData accepts a file descriptor in place of a Blob.
  form.append(field, {
    uri: photo.uri,
    name: photo.name ?? `photo.${EXTENSION_BY_TYPE[type] ?? 'jpg'}`,
    type,
  } as unknown as Blob);
}

export async function buildPhotoForm(photos: LocalPhoto[]): Promise<FormData> {
  const form = new FormData();
  for (const photo of photos) {
    await appendPhoto(form, 'photos', photo);
  }
  return form;
}

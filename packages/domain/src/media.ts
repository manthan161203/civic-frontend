/**
 * The backend answers with photo paths relative to itself (`/uploads/...`) when
 * it stores files locally, and absolute URLs when they live in Cloudinary.
 */
export function getImageUrl(path: string | null | undefined, apiBaseUrl: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const base = apiBaseUrl.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

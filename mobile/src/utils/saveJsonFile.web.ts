/** The web version of `saveJsonFile.ts`: the browser downloads the JSON as a file. */

const JSON_TYPE = 'application/json';
const URL_LIFETIME_MS = 10_000;

export async function saveJsonFile(fileName: string, contents: unknown, _dialogTitle: string): Promise<void> {
  const blob = new Blob([JSON.stringify(contents, null, 2)], { type: JSON_TYPE });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Revoked a moment later: some browsers start reading the URL only after click() returns.
    setTimeout(() => URL.revokeObjectURL(url), URL_LIFETIME_MS);
  }
}

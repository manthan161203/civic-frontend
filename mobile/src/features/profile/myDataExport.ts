/**
 * Download My Data: the account's export (`GET /api/v1/me/export`) saved as a JSON file named
 * `civic-seva-my-data-YYYY-MM-DD.json`, a download on the web and the share sheet on a phone.
 */

import type { MyDataExport } from '@civic/api-types';

import { t } from '@/i18n';
import { saveJsonFile } from '../../utils/saveJsonFile';

const padTwo = (value: number) => String(value).padStart(2, '0');

/** The file name for an export made on `madeOn`, in the user's own calendar day. */
export function buildMyDataFileName(madeOn: Date = new Date()): string {
  const day = `${madeOn.getFullYear()}-${padTwo(madeOn.getMonth() + 1)}-${padTwo(madeOn.getDate())}`;
  return `civic-seva-my-data-${day}.json`;
}

/** Hands an export the server sent to the user as a file. */
export function saveMyDataFile(exported: MyDataExport): Promise<void> {
  return saveJsonFile(buildMyDataFileName(), exported, t('citizen.profile.exportDialogTitle'));
}

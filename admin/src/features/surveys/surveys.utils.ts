/** Survey answers for the CSV export: every page that matches, not just the one on screen. */

import type { RequestOptions } from '@civic/api-client';
import type { SurveyResponse } from '@civic/api-types';

import { surveysApi, type SurveyListParams } from './surveys.api';

/** The most answers the list endpoint returns in one page. */
export const SURVEY_EXPORT_PAGE_SIZE = 100;

export interface SurveyExportProgress {
  loaded: number;
  total: number;
}

/**
 * Every answer matching `filters`, fetched a page of 100 at a time. `onProgress` hears after
 * each page, so a long export can say how far it has got.
 */
export async function fetchAllSurveys(
  filters: Omit<SurveyListParams, 'page' | 'size'>,
  onProgress?: (progress: SurveyExportProgress) => void,
  options: RequestOptions = {},
): Promise<SurveyResponse[]> {
  const surveys: SurveyResponse[] = [];
  for (let page = 1; ; page += 1) {
    const result = await surveysApi.list({ ...filters, page, size: SURVEY_EXPORT_PAGE_SIZE }, options);
    surveys.push(...result.items);
    onProgress?.({ loaded: surveys.length, total: result.total });
    // An empty page ends it too, so a total that shrinks while exporting cannot loop forever.
    if (result.items.length === 0 || surveys.length >= result.total) return surveys;
  }
}

/**
 * The surveys CSV held only the page on screen (C22). The export now fetches
 * every matching page, 100 at a time, with the filters on screen.
 */

import { surveysApi } from '@/features/surveys/surveys.api';
import { fetchAllSurveys } from '@/features/surveys/surveys.utils';

function answers(count, offset = 0) {
  return Array.from({ length: count }, (_, i) => ({ id: `survey-${offset + i}` }));
}

afterEach(() => jest.restoreAllMocks());

it('fetches every page with the filters and reports progress', async () => {
  const list = jest.spyOn(surveysApi, 'list').mockImplementation(async ({ page }) => ({
    items: page < 3 ? answers(100, (page - 1) * 100) : answers(30, 200),
    total: 230,
    page,
    size: 100,
  }));
  const onProgress = jest.fn();
  const filters = { days: 30, speed_rating: 1, fully_resolved: false, q: 'road' };

  const surveys = await fetchAllSurveys(filters, onProgress);

  expect(surveys).toHaveLength(230);
  expect(list.mock.calls.map(([params]) => params)).toEqual([
    { ...filters, page: 1, size: 100 },
    { ...filters, page: 2, size: 100 },
    { ...filters, page: 3, size: 100 },
  ]);
  expect(onProgress.mock.calls.map(([progress]) => progress)).toEqual([
    { loaded: 100, total: 230 },
    { loaded: 200, total: 230 },
    { loaded: 230, total: 230 },
  ]);
});

it('stops at an empty page even if the total said there were more', async () => {
  const list = jest
    .spyOn(surveysApi, 'list')
    .mockResolvedValueOnce({ items: answers(100), total: 250, page: 1, size: 100 })
    .mockResolvedValueOnce({ items: [], total: 250, page: 2, size: 100 });

  const surveys = await fetchAllSurveys({ days: 7 });

  expect(surveys).toHaveLength(100);
  expect(list).toHaveBeenCalledTimes(2);
});

/**
 * AI insights waited on the AI-written summary before showing any figure (B24): one request
 * with `narrative=true`, often 15 seconds on a cold cache. The figures now come from a request
 * without the summary, and the summary fills its own card when it is ready.
 *
 * @jest-environment jsdom
 */

import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AIInsightsPage from '../../app/dashboard/ai-insights/page';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { insightsApi } from '@/features/insights/insights.api';

const FIGURES = {
  period_days: 30,
  period_start: '2026-11-11T00:00:00Z',
  generated_at: '2026-12-11T00:00:00Z',
  ai_quality: {
    total_issues: 40,
    analysed: 32,
    low_confidence: 3,
    poor_resolutions: 1,
    avg_confidence: 0.81,
    low_confidence_threshold: 0.6,
  },
  throughput: {},
  movement: [],
  anomalies: [],
  narrative: null,
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AIInsightsPage />
    </QueryClientProvider>,
  );
}

afterEach(() => jest.restoreAllMocks());

it('shows the figures while the summary is still being written', async () => {
  let finishNarrative;
  jest.spyOn(insightsApi, 'getInsights').mockImplementation((days, narrative) =>
    narrative
      ? new Promise((resolve) => {
          finishNarrative = resolve;
        })
      : Promise.resolve(FIGURES),
  );
  jest.spyOn(adminIssuesApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, size: 20 });

  renderPage();

  expect(await screen.findByText('Issues analysed')).toBeInTheDocument();
  expect(screen.getByRole('status', { name: 'Writing the summary' })).toBeInTheDocument();
  expect(insightsApi.getInsights).toHaveBeenCalledWith(30, false, expect.anything());
  expect(insightsApi.getInsights).toHaveBeenCalledWith(30, true, expect.anything());

  finishNarrative({ ...FIGURES, narrative: 'Roads reports doubled in Raiya.' });
  expect(await screen.findByText('Roads reports doubled in Raiya.')).toBeInTheDocument();
  expect(screen.queryByRole('status', { name: 'Writing the summary' })).not.toBeInTheDocument();
});

it('keeps the figures and offers a retry when the summary fails', async () => {
  jest
    .spyOn(insightsApi, 'getInsights')
    .mockImplementation((days, narrative) =>
      narrative ? Promise.reject(new Error('model timed out')) : Promise.resolve(FIGURES),
    );
  jest.spyOn(adminIssuesApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, size: 20 });

  renderPage();

  expect(await screen.findByText('The summary could not be written just now.')).toBeInTheDocument();
  expect(screen.getByText('Issues analysed')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});

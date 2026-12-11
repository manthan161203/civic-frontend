/**
 * Admins never saw their alerts (B26): the server wrote "Issue needs a worker", SOS,
 * escalations and the rest for them, but the console never called `/me/notifications`, and the
 * bell counted only messages. These cover the API calls, the inbox and the header bell.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import * as http from '@/api/http';
import { notificationsApi } from '@/features/notifications/notifications.api';
import {
  buildNotificationHref,
  buildNotificationListParams,
  formatBadgeCount,
  getNotificationTypeLabel,
} from '@/features/notifications/notifications.utils';
import NotificationsPage from '../../app/dashboard/notifications/page';
import NotificationsBell from '@/components/layout/NotificationsBell';

jest.mock('@/api/http', () => ({
  get: jest.fn(),
  post: jest.fn(),
  del: jest.fn(),
  patch: jest.fn(),
  put: jest.fn(),
}));

const NEEDS_WORKER = {
  id: 'note-1',
  issue_id: 'fa600bbb-0000-0000-0000-000000000000',
  title: 'Issue needs a worker',
  body: 'Garbage at Raiya #fa600bbb has no worker on duty.',
  type: 'system',
  is_read: false,
  created_at: '2026-12-11T09:00:00Z',
};
const SOS_READ = {
  id: 'note-2',
  issue_id: null,
  title: 'SOS from a worker',
  body: 'Ravi pressed SOS.',
  type: 'system',
  is_read: true,
  created_at: '2026-12-10T09:00:00Z',
};

function renderWithQueries(element) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>);
}

afterEach(() => jest.clearAllMocks());

describe('notificationsApi', () => {
  it('calls the /me/notifications routes', async () => {
    http.get.mockResolvedValue({});
    http.post.mockResolvedValue(null);
    http.del.mockResolvedValue(null);

    await notificationsApi.list({ unread_only: true, page: 2, size: 20 });
    expect(http.get).toHaveBeenLastCalledWith('/api/v1/me/notifications', {
      params: { unread_only: true, page: 2, size: 20 },
    });
    await notificationsApi.getCount();
    expect(http.get).toHaveBeenLastCalledWith('/api/v1/me/notifications/count', {});
    await notificationsApi.markRead('note-1');
    expect(http.post).toHaveBeenLastCalledWith('/api/v1/me/notifications/note-1/read');
    await notificationsApi.markAllRead();
    expect(http.post).toHaveBeenLastCalledWith('/api/v1/me/notifications/read-all');
    await notificationsApi.delete('note-1');
    expect(http.del).toHaveBeenLastCalledWith('/api/v1/me/notifications/note-1');
  });
});

describe('notifications.utils', () => {
  it('opens the issue an alert is about', () => {
    expect(buildNotificationHref({ issue_id: 'abc' })).toBe('/dashboard/issues?issue_id=abc');
    expect(buildNotificationHref({ issue_id: null })).toBeNull();
  });

  it('asks for unread ones unless All is chosen', () => {
    expect(buildNotificationListParams('unread', { page: 1, size: 20 })).toEqual({
      page: 1,
      size: 20,
      unread_only: true,
    });
    expect(buildNotificationListParams('all', { page: 3, size: 20 })).toEqual({ page: 3, size: 20 });
  });

  it('labels types and caps the badge', () => {
    expect(getNotificationTypeLabel('assignment')).toBe('Assignment');
    expect(getNotificationTypeLabel('something_new')).toBe('Alert');
    expect(formatBadgeCount(7)).toBe('7');
    expect(formatBadgeCount(140)).toBe('99+');
  });
});

describe('the inbox', () => {
  beforeEach(() => {
    http.get.mockImplementation((path, config) => {
      if (path === '/api/v1/me/notifications/count') return Promise.resolve({ unread: 1, total: 2 });
      const items = config?.params?.unread_only ? [NEEDS_WORKER] : [NEEDS_WORKER, SOS_READ];
      return Promise.resolve({ items, total: items.length, page: 1, size: 20 });
    });
    http.post.mockResolvedValue({ count: 1 });
    http.del.mockResolvedValue(null);
  });

  it('lists unread alerts, and an alert about an issue opens it', async () => {
    renderWithQueries(<NotificationsPage />);

    const row = (await screen.findByText('Issue needs a worker')).closest('li');
    expect(within(row).getByRole('link', { name: 'Open issue' })).toHaveAttribute(
      'href',
      `/dashboard/issues?issue_id=${NEEDS_WORKER.issue_id}`,
    );
    expect(screen.queryByText('SOS from a worker')).not.toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith('/api/v1/me/notifications', {
      params: { page: 1, size: 20, unread_only: true },
      signal: expect.anything(),
    });

    await userEvent.click(screen.getByRole('radio', { name: 'All' }));
    expect(await screen.findByText('SOS from a worker')).toBeInTheDocument();
  });

  it('marks one read, marks all read and deletes', async () => {
    renderWithQueries(<NotificationsPage />);
    const row = (await screen.findByText('Issue needs a worker')).closest('li');

    await userEvent.click(within(row).getByRole('button', { name: 'Mark read' }));
    await waitFor(() => expect(http.post).toHaveBeenCalledWith('/api/v1/me/notifications/note-1/read'));

    await userEvent.click(within(row).getByRole('button', { name: 'Delete this notification' }));
    await waitFor(() => expect(http.del).toHaveBeenCalledWith('/api/v1/me/notifications/note-1'));

    await userEvent.click(screen.getByRole('button', { name: /Mark all read/ }));
    await waitFor(() => expect(http.post).toHaveBeenCalledWith('/api/v1/me/notifications/read-all'));
  });
});

it('shows the unread alert count on the header bell', async () => {
  http.get.mockResolvedValue({ unread: 3, total: 9 });
  renderWithQueries(<NotificationsBell />);

  expect(await screen.findByRole('link', { name: 'Notifications, 3 unread' })).toHaveAttribute(
    'href',
    '/dashboard/notifications',
  );
  expect(http.get).toHaveBeenCalledWith('/api/v1/me/notifications/count', { signal: expect.anything() });
});

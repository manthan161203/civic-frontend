/**
 * The grouped sidebar as a ward admin sees it: groups are disclosure buttons, the open page is
 * marked, and a collapsed group hides its links and is remembered.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Sidebar from '@/components/layout/Sidebar';
import { COLLAPSED_GROUPS_STORAGE_KEY } from '@/components/layout/navigation.constants';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/sla',
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/store/authStore', () => ({
  useAuthStore: () => ({ user: { role: 'ward_admin', name: 'Asha' }, logout: jest.fn() }),
}));

jest.mock('@/features/insights/insights.api', () => ({
  insightsApi: {
    getScope: () =>
      Promise.resolve({ district_name: 'Rajkot', taluka_name: 'Rajkot City', ward_name: 'Ward 4' }),
  },
}));

beforeEach(() => {
  window.localStorage.clear();
});

describe('Sidebar', () => {
  it('groups the pages under disclosure buttons and marks the open page', async () => {
    render(<Sidebar />);
    const navigation = screen.getByRole('navigation', { name: 'Main' });

    const issuesGroup = within(navigation).getByRole('button', { name: 'Issues' });
    expect(issuesGroup).toHaveAttribute('aria-expanded', 'true');
    expect(within(navigation).getByRole('link', { name: 'SLA monitor' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(navigation).queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
    await screen.findByText('Ward 4', { exact: false });
  });

  it('hides a collapsed group and remembers it', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);
    const moderation = screen.getByRole('button', { name: 'Moderation' });

    await user.click(moderation);

    expect(moderation).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Flags' })).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(COLLAPSED_GROUPS_STORAGE_KEY))).toEqual([
      'moderation',
    ]);
    await screen.findByText('Ward 4', { exact: false });
  });

  it('keeps the open page visible even if its group was collapsed before', async () => {
    window.localStorage.setItem(COLLAPSED_GROUPS_STORAGE_KEY, JSON.stringify(['issues']));
    render(<Sidebar />);

    expect(await screen.findByRole('link', { name: 'SLA monitor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Issues' })).toHaveAttribute('aria-expanded', 'true');
  });
});

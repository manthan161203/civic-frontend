/** The sidebar folds down to its icons and remembers it; every page link keeps its name. */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Sidebar from '@/components/layout/Sidebar';
import { SIDEBAR_FOLDED_STORAGE_KEY } from '@/components/layout/navigation.constants';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/issues',
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/store/authStore', () => ({
  useAuthStore: () => ({ user: { role: 'admin', name: 'Asha Patel' } }),
}));

beforeEach(() => {
  window.localStorage.clear();
});

it('folds to icons, keeps each link named, and remembers the choice', async () => {
  const user = userEvent.setup();
  render(<Sidebar />);

  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

  const navigation = screen.getByRole('navigation', { name: 'Main' });
  expect(within(navigation).queryByRole('button', { name: 'Issues' })).not.toBeInTheDocument();
  expect(within(navigation).getByRole('link', { name: 'All issues' })).toHaveAttribute('aria-current', 'page');
  expect(within(navigation).getByRole('link', { name: 'Help' })).toBeInTheDocument();
  expect(window.localStorage.getItem(SIDEBAR_FOLDED_STORAGE_KEY)).toBe('true');

  await user.click(screen.getByRole('button', { name: 'Expand sidebar' }));
  expect(within(navigation).getByRole('button', { name: 'Issues' })).toHaveAttribute('aria-expanded', 'true');
});

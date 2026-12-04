/** The theme switch: three radios, and choosing one applies and remembers it. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ThemeSwitch from '@/components/layout/ThemeSwitch';
import { THEME_STORAGE_KEY } from '@/lib/theme';

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

it('applies and remembers the chosen theme', async () => {
  const user = userEvent.setup();
  render(<ThemeSwitch />);
  const group = screen.getByRole('radiogroup', { name: 'Theme' });
  expect(screen.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');

  await user.click(screen.getByRole('radio', { name: 'Dark' }));

  expect(group).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
});

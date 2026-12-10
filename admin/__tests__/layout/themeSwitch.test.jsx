/** The theme switch: light by default, and choosing dark applies and remembers it. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ThemeSwitch from '@/components/layout/ThemeSwitch';
import { THEME_STORAGE_KEY } from '@/lib/theme';

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

it('starts light, with no system option', () => {
  render(<ThemeSwitch />);

  expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'false');
  expect(screen.queryByRole('radio', { name: 'System' })).not.toBeInTheDocument();
});

it('applies and remembers the chosen theme', async () => {
  const user = userEvent.setup();
  render(<ThemeSwitch />);

  await user.click(screen.getByRole('radio', { name: 'Dark' }));

  expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

  await user.click(screen.getByRole('radio', { name: 'Light' }));

  expect(document.documentElement.dataset.theme).toBe('light');
  expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
});

it('moves between the options with the arrow keys', async () => {
  const user = userEvent.setup();
  render(<ThemeSwitch />);

  await user.tab();
  expect(screen.getByRole('radio', { name: 'Light' })).toHaveFocus();
  await user.keyboard('{ArrowRight}');

  expect(screen.getByRole('radio', { name: 'Dark' })).toHaveFocus();
  expect(document.documentElement.dataset.theme).toBe('dark');
});

/**
 * Admin foundations: toasts go through sonner, motion honours reduced motion, skeletons wait
 * before they show, and the command palette lists only the pages the admin may open.
 */

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducedMotionConfig } from 'motion/react';
import { toast } from 'sonner';

import CommandPalette, { buildIssueSearchHref } from '@/components/layout/CommandPalette';
import Skeleton from '@/components/ui/Skeleton';
import MotionProvider from '@/lib/MotionProvider';
import { useUiStore } from '@/store/uiStore';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/dashboard',
}));

jest.mock('@/store/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { role: 'ward_admin' } }),
}));

jest.mock('sonner', () => ({
  toast: { success: jest.fn(() => 1), error: jest.fn(() => 2), warning: jest.fn(), info: jest.fn() },
}));

beforeEach(() => {
  mockPush.mockClear();
});

describe('toasts', () => {
  it('keep the addToast call and show through sonner', () => {
    const id = useUiStore.getState().addToast('Saved', 'success', 2000);

    expect(toast.success).toHaveBeenCalledWith('Saved', { duration: 2000 });
    expect(id).toBe(1);
  });

  it('stay until dismissed when the duration is 0', () => {
    useUiStore.getState().addToast('Offline', 'error', 0);

    expect(toast.error).toHaveBeenCalledWith('Offline', { duration: Infinity });
  });
});

describe('motion', () => {
  function ReducedMotionProbe() {
    return <span>{useReducedMotionConfig() ? 'reduced' : 'full'}</span>;
  }

  it('turns movement off when the system asks for reduced motion', () => {
    const original = window.matchMedia;
    window.matchMedia = (query) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    });
    try {
      render(
        <MotionProvider>
          <ReducedMotionProbe />
        </MotionProvider>,
      );
      expect(screen.getByText('reduced')).toBeInTheDocument();
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('Skeleton', () => {
  it('stays empty for the first 150 ms, so a fast load shows no flash', () => {
    jest.useFakeTimers();
    try {
      const { container } = render(<Skeleton />);
      const block = container.querySelector('span');
      expect(block).toHaveAttribute('data-visible', 'false');

      act(() => jest.advanceTimersByTime(150));

      expect(block).toHaveAttribute('data-visible', 'true');
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('CommandPalette', () => {
  it('opens on Ctrl+K and lists only the pages the admin may open', async () => {
    const user = userEvent.setup();
    render(<CommandPalette />);

    await user.keyboard('{Control>}k{/Control}');

    expect(screen.getByRole('option', { name: /SLA monitor/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Locations/ })).not.toBeInTheDocument();
  });

  it('goes to the page picked', async () => {
    const user = userEvent.setup();
    render(<CommandPalette />);
    await user.keyboard('{Control>}k{/Control}');

    await user.click(screen.getByRole('option', { name: /Blocked tasks/ }));

    expect(mockPush).toHaveBeenCalledWith('/dashboard/blocked-tasks');
  });

  it('searches issues for what was typed', async () => {
    const user = userEvent.setup();
    render(<CommandPalette />);
    await user.keyboard('{Control>}k{/Control}');

    await user.keyboard('open manhole');
    await user.click(screen.getByRole('option', { name: /Search issues for/ }));

    expect(mockPush).toHaveBeenCalledWith(buildIssueSearchHref('open manhole'));
    expect(buildIssueSearchHref('open manhole')).toBe('/dashboard/issues?search=open%20manhole');
  });
});

/** IconButton's tooltip: shown on keyboard focus and hover, and the name stays on the button. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import IconButton from '@/components/ui/IconButton';

describe('IconButton tooltip', () => {
  it('names the button and shows its label on keyboard focus', async () => {
    const user = userEvent.setup();
    render(<IconButton icon="close" label="Close dialog" />);
    const button = screen.getByRole('button', { name: 'Close dialog' });
    expect(button).not.toHaveAttribute('title');

    await user.tab();

    expect(button).toHaveFocus();
    expect(await screen.findByText('Close dialog')).toBeInTheDocument();
  });

  it('shows its label on hover', async () => {
    const user = userEvent.setup();
    render(<IconButton icon="close" label="Delete issue" tone="danger" />);

    await user.hover(screen.getByRole('button', { name: 'Delete issue' }));

    expect(await screen.findByText('Delete issue', {}, { timeout: 2000 })).toBeInTheDocument();
  });
});

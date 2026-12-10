'use client';

import type { ReactNode, RefObject } from 'react';

import type { IconName } from './Icon';
import Modal from './Modal';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  icon?: IconName;
  /** Full-bleed content above the title, such as the issue's photo. */
  media?: ReactNode;
  /** Pinned to the bottom of the sheet. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dismissible?: boolean;
  initialFocus?: RefObject<HTMLElement>;
  children: ReactNode;
}

/**
 * A detail panel that slides in from the right, so the list behind it stays in view. It is the
 * dialog primitive placed at the side: same focus trap, Escape and backdrop rules.
 */
export default function Sheet({ size = 'md', ...props }: SheetProps) {
  return <Modal placement="side" size={size} {...props} />;
}

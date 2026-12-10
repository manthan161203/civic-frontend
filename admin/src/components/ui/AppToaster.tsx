'use client';

import { Toaster } from 'sonner';

import { TOAST_DURATION_MS } from '../../lib/toast';

/**
 * Where toasts appear: bottom right, four seconds, swipe or click to dismiss. Colours come
 * from the theme tokens through the sonner variables set in globals.css.
 */
export default function AppToaster() {
  return <Toaster position="bottom-right" closeButton duration={TOAST_DURATION_MS} gap={8} />;
}

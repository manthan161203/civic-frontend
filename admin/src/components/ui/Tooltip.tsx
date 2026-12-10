'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement } from 'react';

/** Shows quickly enough to answer "what does this icon do?" without flickering on a pass-over. */
export const TOOLTIP_OPEN_DELAY_MS = 300;

interface TooltipProps {
  /** The text shown. It repeats the control's own accessible name, so it is visual only. */
  label: string;
  /** The control the tooltip describes; it must forward its ref and props. */
  children: ReactElement;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

/**
 * A small label beside a control, on hover and on keyboard focus (the browser's `title`
 * tooltip shows on neither focus nor touch, and only after about a second). Built on Base UI.
 */
export default function Tooltip({ label, children, side = 'top' }: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger delay={TOOLTIP_OPEN_DELAY_MS} render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={6} className="z-50">
          <BaseTooltip.Popup
            className="rounded-[8px] bg-ink px-2.5 py-1.5 text-xs font-semibold text-canvas shadow-elevation-2
              transition-opacity duration-[var(--duration-short-2)]
              data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
          >
            {label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

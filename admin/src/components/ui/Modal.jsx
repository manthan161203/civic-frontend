'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { m } from 'motion/react';
import { duration, easing } from '@civic/ui-tokens';
import IconButton from './IconButton';
import Icon from './Icon';

/**
 * The dialog.
 *
 * Around twenty-seven overlays exist in the console, each a hand-written
 * `<div className="fixed inset-0 bg-black/40 …">`. None of them traps focus,
 * closes on Escape, locks background scroll, or carries a dialog role — and all
 * of them share one destructive bug:
 *
 *     <div className="fixed inset-0 …" onClick={onClose}>
 *       <div onClick={(e) => e.stopPropagation()}> … </div>
 *
 * A text-selection drag that *starts* inside the panel and *ends* on the
 * backdrop fires the backdrop's `onClick` — because a click is dispatched to
 * the nearest common ancestor of mousedown and mouseup. Selecting a phone
 * number in a form and releasing slightly outside the panel closes the dialog
 * and destroys everything typed into it. This closes only when both mousedown
 * and mouseup landed on the backdrop.
 *
 * Rendered through a portal because the current modals are nested inside
 * `<main className="overflow-y-auto p-6">`, and a `fixed` element inside a
 * scroll container is a containing-block hazard.
 *
 * `placement="side"` turns it into a side sheet: full height on the right, sliding in with the
 * emphasized-decelerate curve (and not moving at all under reduced motion, through the app's
 * MotionConfig). Detail views use it, so the list behind stays in view.
 */

/**
 * @typedef {object} ModalProps
 * @property {boolean} open
 * @property {() => void} onClose fired by Escape, the backdrop, and the ✕
 * @property {string} [title]
 * @property {string} [description]
 * @property {'sm'|'md'|'lg'|'xl'} [size='md']
 * @property {'center'|'side'} [placement='center']
 * @property {string} [icon] a name from Icon, shown on a soft tile beside the title
 * @property {React.ReactNode} [media] full-bleed content above the header, e.g. a side sheet's photo
 * @property {React.ReactNode} [footer] pinned below a scrolling body
 * @property {boolean} [dismissible=true] set false while a mutation is in flight
 * @property {React.RefObject<HTMLElement>} [initialFocus]
 * @property {React.ReactNode} children
 */

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** @param {ModalProps} props */
export default function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  placement = 'center',
  icon,
  media,
  footer,
  dismissible = true,
  initialFocus,
  children,
}) {
  const panelRef = useRef(null);
  const backdropMouseDown = useRef(false);
  const restoreFocusTo = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  // createPortal needs a DOM target, which does not exist during SSR.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const requestClose = useCallback(() => {
    if (dismissible) onClose?.();
  }, [dismissible, onClose]);

  /* ── Escape ─────────────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        requestClose();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, requestClose]);

  /* ── Background scroll lock ─────────────────────────────────────────────── */
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  /* ── Focus in on open, back to the trigger on close ─────────────────────── */
  useEffect(() => {
    if (!open) return undefined;

    restoreFocusTo.current = document.activeElement;

    // A frame later: the panel has to be in the document before it can be
    // focused, and initialFocus targets a child that renders with it.
    const raf = requestAnimationFrame(() => {
      const target =
        initialFocus?.current ??
        panelRef.current?.querySelector(FOCUSABLE) ??
        panelRef.current;
      target?.focus?.();
    });

    return () => {
      cancelAnimationFrame(raf);
      // Returning focus is the half everyone forgets. Without it, closing a
      // dialog drops the caret at the top of the document and a keyboard user
      // has to tab back to where they were.
      restoreFocusTo.current?.focus?.();
    };
  }, [open, initialFocus]);

  /* ── Focus trap ─────────────────────────────────────────────────────────── */
  const onKeyDownTrap = (e) => {
    if (e.key !== 'Tab' || !panelRef.current) return;

    // Visibility is checked without `offsetParent`.
    //
    // `offsetParent` is null for any element inside a `position: fixed`
    // ancestor — which is every element in this dialog — so filtering on it
    // emptied the list and disabled the trap entirely. It is also always null
    // under jsdom, so the bug was invisible to a naive test.
    const focusable = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(
      (el) =>
        !el.hasAttribute('hidden') &&
        el.getAttribute('aria-hidden') !== 'true' &&
        !el.closest('[hidden], [aria-hidden="true"]'),
    );

    if (focusable.length === 0) {
      e.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!open || !mounted) return null;

  const isSide = placement === 'side';
  const Panel = m.div;
  // Side sheets slide in from the right; dialogs rise and scale in a touch. Both stay still
  // under reduced motion, through the app's MotionConfig.
  const panelMotion = isSide
    ? {
        initial: { x: '100%' },
        animate: { x: 0 },
        transition: { duration: duration.medium2 / 1000, ease: easing.emphasizedDecelerate },
      }
    : {
        initial: { opacity: 0, y: 8, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        transition: { duration: duration.medium1 / 1000, ease: easing.emphasizedDecelerate },
      };

  return createPortal(
    <div
      className={
        isSide
          ? 'fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-[2px]'
          : 'fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-[3px] sm:items-center'
      }
      // Both halves of the gesture must land on the backdrop. Tracking only
      // the click is what lets a selection drag out of the panel destroy the
      // form — see the note at the top of this file.
      onMouseDown={(e) => {
        backdropMouseDown.current = e.target === e.currentTarget;
      }}
      onMouseUp={(e) => {
        if (backdropMouseDown.current && e.target === e.currentTarget) requestClose();
        backdropMouseDown.current = false;
      }}
    >
      <Panel
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDownTrap}
        {...panelMotion}
        className={
          isSide
            ? `flex h-full w-full ${SIZES[size]} flex-col overflow-hidden border-l border-border bg-surface shadow-elevation-3 outline-none sm:rounded-l-sheet`
            : `my-auto flex w-full ${SIZES[size]} max-h-[calc(100vh-2rem)] flex-col overflow-hidden
          rounded-sheet border border-border bg-surface shadow-elevation-3 outline-none`
        }
      >
        {media}
        {(title || dismissible) && (
          <header className="flex items-start gap-3.5 px-6 pb-2 pt-5">
            {icon && (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                <Icon name={icon} size={20} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {title && (
                <h2 id={titleId} className="text-heading font-bold tracking-tight text-ink">
                  {title}
                </h2>
              )}
              {description && (
                <p id={descriptionId} className="mt-1 text-label font-normal text-ink-subtle">
                  {description}
                </p>
              )}
            </div>
            {dismissible && (
              <IconButton icon="close" label="Close dialog" tone="soft" onClick={requestClose} />
            )}
          </header>
        )}

        {/* Only the body scrolls, so the header and the action buttons stay put
            on a long form — several current modals scroll the whole panel and
            push their own Save button off screen. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-divider bg-surface-alt px-6 py-4">
            {footer}
          </footer>
        )}
      </Panel>
    </div>,
    document.body,
  );
}

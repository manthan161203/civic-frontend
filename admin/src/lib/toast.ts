import { toast } from 'sonner';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

export const TOAST_DURATION_MS = 4000;

/** Shows a toast and returns its id; ``durationMs`` 0 keeps it until dismissed. */
export function showToast(
  message: string,
  kind: ToastKind = 'info',
  durationMs: number = TOAST_DURATION_MS,
): string | number {
  const options = { duration: durationMs > 0 ? durationMs : Infinity };
  return toast[kind](message, options);
}

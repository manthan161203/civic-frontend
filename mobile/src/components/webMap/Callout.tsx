import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';

import type { CalloutProps } from './webMap.types';

/**
 * The content shown when a marker is tapped; rendered by its Marker. Both web maps share this
 * one component, because a Marker finds its Callout by comparing the element's type with it.
 */
export function Callout({ children }: CalloutProps) {
  return <>{children}</>;
}

/** The Callout among a Marker's children, if it has one. */
export function findCallout(children: ReactNode): ReactElement<CalloutProps> | undefined {
  return Children.toArray(children).find(
    (child): child is ReactElement<CalloutProps> => isValidElement(child) && child.type === Callout,
  );
}

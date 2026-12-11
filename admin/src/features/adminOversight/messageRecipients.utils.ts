/**
 * The recipient list of the Messages compose form.
 */

import { getRoleLabel } from '@civic/domain';
import type { MessagePerson, MessageRecipientResponse } from '@civic/api-types';

export interface RecipientOption {
  value: string;
  label: string;
}

/** "Asha Patel · District Admin · Rajkot": who they are, their rank and their place. */
export function formatRecipientLabel(recipient: Pick<MessageRecipientResponse, 'name' | 'role' | 'place_name'>): string {
  return [recipient.name || 'Unnamed admin', getRoleLabel(recipient.role), recipient.place_name]
    .filter(Boolean)
    .join(' · ');
}

/**
 * The options for the recipient select. A reply keeps the person who wrote first in the list
 * even when the server's list leaves them out: a ward admin may answer a super admin they could
 * not have written to first.
 */
export function buildRecipientOptions(
  recipients: readonly MessageRecipientResponse[],
  replyTo?: Pick<MessagePerson, 'id' | 'name' | 'role'> | null,
): RecipientOption[] {
  const options = recipients.map((recipient) => ({ value: recipient.id, label: formatRecipientLabel(recipient) }));
  if (replyTo?.id && !recipients.some((recipient) => recipient.id === replyTo.id)) {
    options.unshift({
      value: replyTo.id,
      label: formatRecipientLabel({ name: replyTo.name, role: replyTo.role ?? '', place_name: null }),
    });
  }
  return options;
}

/** The options whose label contains `query`, ignoring case; the chosen one always stays. */
export function filterRecipientOptions(
  options: readonly RecipientOption[],
  query: string,
  selectedId = '',
): RecipientOption[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...options];
  return options.filter((option) => option.value === selectedId || option.label.toLowerCase().includes(needle));
}

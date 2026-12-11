import { toApiError } from '@civic/api-client';
import type { IssueResponse } from '@civic/api-types';
import { getIssueTypeLabel } from '@civic/domain';
import { getLanguage } from '@/i18n';

export const MAX_MESSAGE_CHARACTERS = 2000;
/** The character count shows once a message gets this close to the limit. */
export const SHOW_COUNT_FROM = 1800;

export interface Suggestion {
  label: string;
  prompt: string;
}

export const GENERAL_SUGGESTIONS: readonly Suggestion[] = [
  { label: 'My reports', prompt: 'Summarise the issues I have reported and where each one stands.' },
  { label: 'Ward health', prompt: 'How is my ward doing on civic issues?' },
  { label: 'What the statuses mean', prompt: 'Explain what each issue status means.' },
  { label: 'How to report', prompt: 'How do I report a civic issue well?' },
  { label: 'My points', prompt: 'How many reward points and badges do I have?' },
];

export function buildIssueSuggestions(issue: IssueResponse): Suggestion[] {
  const type = getIssueTypeLabel(issue.issue_type, getLanguage()).toLowerCase();
  return [
    { label: 'Where it stands', prompt: 'Where does this issue stand, and what happens next?' },
    { label: 'How long it takes', prompt: `How long does a ${type} issue usually take to resolve?` },
    { label: 'If it is not fixed', prompt: 'What can I do if this is not fixed soon?' },
  ];
}

export type ReplyPart = { text: string; isBold: boolean; isCode: boolean };
export type ReplyBlock =
  | { kind: 'paragraph'; parts: ReplyPart[] }
  | { kind: 'bullet'; parts: ReplyPart[] };

const BULLET = /^(?:[*•-]|\d+[.)])\s+/;
/** `**bold**` or `` `code` `` (the model quotes ids such as an issue reference this way). */
const INLINE_MARK = /\*\*([^*]+)\*\*|`([^`]+)`/g;

function splitInline(line: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE_MARK)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: line.slice(last, start), isBold: false, isCode: false });
    const [, boldText, codeText] = match;
    parts.push(
      boldText !== undefined
        ? { text: boldText, isBold: true, isCode: false }
        : { text: codeText, isBold: false, isCode: true },
    );
    last = start + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), isBold: false, isCode: false });
  return parts;
}

/** The assistant's reply as paragraphs and bullet points, with **bold** and `code` kept, marks removed. */
export function parseReply(reply: string): ReplyBlock[] {
  return reply
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      BULLET.test(line)
        ? { kind: 'bullet', parts: splitInline(line.replace(BULLET, '')) }
        : { kind: 'paragraph', parts: splitInline(line) },
    );
}

/** What to tell the user when a turn fails, in plain words. */
export function describeChatError(error: unknown): string {
  const apiError = toApiError(error);
  if (apiError.kind === 'rateLimited') {
    return "You've asked as many questions as you can today. Try again tomorrow.";
  }
  if (apiError.kind === 'network' || apiError.kind === 'timeout') {
    return 'No connection. Check your internet and send it again.';
  }
  if (apiError.status === 503) {
    return 'The assistant is unavailable right now. Please try again in a little while.';
  }
  return 'Something went wrong with that question. Please try again.';
}

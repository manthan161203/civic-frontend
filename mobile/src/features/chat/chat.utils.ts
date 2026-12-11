import { toApiError } from '@civic/api-client';
import type { IssueResponse } from '@civic/api-types';
import { getIssueTypeLabel } from '@civic/domain';
import { getLanguage, t } from '@/i18n';

export const MAX_MESSAGE_CHARACTERS = 2000;
/** The character count shows once a message gets this close to the limit. */
export const SHOW_COUNT_FROM = 1800;

export interface Suggestion {
  label: string;
  prompt: string;
}

/** The prompt is sent as the user's own question, so it is in the language they read the app in. */
export function buildGeneralSuggestions(): Suggestion[] {
  return [
    { label: t('issue.chat.suggestMyReports'), prompt: t('issue.chat.promptMyReports') },
    { label: t('issue.chat.suggestWardHealth'), prompt: t('issue.chat.promptWardHealth') },
    { label: t('issue.chat.suggestStatuses'), prompt: t('issue.chat.promptStatuses') },
    { label: t('issue.chat.suggestHowToReport'), prompt: t('issue.chat.promptHowToReport') },
    { label: t('issue.chat.suggestMyPoints'), prompt: t('issue.chat.promptMyPoints') },
  ];
}

export function buildIssueSuggestions(issue: IssueResponse): Suggestion[] {
  const type = getIssueTypeLabel(issue.issue_type, getLanguage()).toLowerCase();
  return [
    { label: t('issue.chat.suggestWhereItStands'), prompt: t('issue.chat.promptWhereItStands') },
    { label: t('issue.chat.suggestHowLong'), prompt: t('issue.chat.promptHowLong', { type }) },
    { label: t('issue.chat.suggestNotFixed'), prompt: t('issue.chat.promptNotFixed') },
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
    return t('issue.chat.errorRateLimited');
  }
  if (apiError.kind === 'network' || apiError.kind === 'timeout') {
    return t('issue.chat.errorOffline');
  }
  if (apiError.status === 503) {
    return t('issue.chat.errorUnavailable');
  }
  return t('issue.chat.errorGeneric');
}

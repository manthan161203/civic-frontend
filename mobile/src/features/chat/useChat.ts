import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { chatApi } from './chat.api';
import { describeChatError } from './chat.utils';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** A failed turn, shown as an error the user can send again. */
  failedPrompt?: string;
}

let messageCount = 0;
function nextMessageId(): string {
  messageCount += 1;
  return `message-${messageCount}`;
}

/** The conversation on this screen; turns go to /api/v1/chat one at a time. */
export function useChat(issueId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const turn = useMutation({
    mutationFn: (prompt: string) => chatApi.send(prompt, issueId),
    onSuccess: (response) => {
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'assistant', text: response.reply },
      ]);
    },
    onError: (error, prompt) => {
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'assistant', text: describeChatError(error), failedPrompt: prompt },
      ]);
    },
  });

  const send = (text: string) => {
    const prompt = text.trim();
    if (!prompt || turn.isPending) return;
    setMessages((current) => [...current, { id: nextMessageId(), role: 'user', text: prompt }]);
    turn.mutate(prompt);
  };

  return { messages, send, isSending: turn.isPending };
}

import type { ChatEvent } from './chat.types';
import { createStreamDecoder, extractSseEvents, parseChatEvent } from './sse-parser';
import { supabase } from '../../../shared/supabase/client';

/** Ошибка запроса к помощнику с текстом, который можно показать пользователю как есть. */
export class ChatRequestError extends Error {}

function describeHttpError(status: number): string {
  if (status === 401 || status === 403) {
    return 'Сессия истекла. Войдите в аккаунт заново.';
  }
  if (status === 429 || status === 503) {
    return 'Помощник сейчас перегружен. Попробуйте через минуту.';
  }
  return 'Помощник не ответил. Попробуйте ещё раз.';
}

export async function* streamChat(
  message: string,
  chatId: string,
  signal: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const { data } = await supabase.auth.getSession();

  const token = data.session?.access_token;

  if (!token) {
    throw new ChatRequestError('Сессия истекла. Войдите в аккаунт заново.');
  }

  let response: Response;
  try {
    response = await fetch(`${import.meta.env.VITE_AGENT_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ chat_id: chatId, message }),
      signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw e;
    }
    throw new ChatRequestError('Нет связи с помощником. Проверьте интернет и попробуйте ещё раз.');
  }

  if (!response.ok || !response.body) {
    throw new ChatRequestError(describeHttpError(response.status));
  }

  const reader = response.body.getReader();
  const decode = createStreamDecoder();

  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunkText = decode(value);
      const { events, remainder } = extractSseEvents(buffer, chunkText);
      buffer = remainder;

      for (const raw of events) {
        yield parseChatEvent(raw);
      }
    }
    // Последнее событие могло прийти без завершающей пустой строки.
    const { events: tail } = extractSseEvents(buffer, '\n\n');
    for (const raw of tail) {
      yield parseChatEvent(raw);
    }
  } finally {
    reader.releaseLock();
  }
}

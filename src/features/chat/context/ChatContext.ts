import { createContext } from 'react';
import type { useChatController } from '../hooks/useChatController';

export type ChatContextValue = ReturnType<typeof useChatController>;

export const ChatContext = createContext<ChatContextValue | null>(null);

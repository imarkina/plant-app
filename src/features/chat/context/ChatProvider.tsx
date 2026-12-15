import type { ReactNode } from 'react';
import { ChatContext } from './ChatContext';
import { useChatController } from '../hooks/useChatController';

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const chat = useChatController();
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>;
};

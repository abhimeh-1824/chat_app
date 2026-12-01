import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';

import { chats, type ChatType } from './chat.model.ts';

export type ChatEntity = InferSelectModel<typeof chats>;
export type ChatInput = InferInsertModel<typeof chats>;

export interface ChatWithMembers {
  chatId: string;
  memberIds: string[];
  adminIds: string[];
  type: ChatType;
  name: string | null;
  isAdmin: boolean;
  created: string;
  updated: string;
}

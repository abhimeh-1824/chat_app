import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';

import { chatMembers } from './chatMember.model.ts';

export type ChatMemberEntity = InferSelectModel<typeof chatMembers>;
export type ChatMemberInput = InferInsertModel<typeof chatMembers>;

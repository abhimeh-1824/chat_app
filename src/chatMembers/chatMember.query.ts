import { and, asc, eq, inArray } from 'drizzle-orm';

import Database from '#src/db/sql.db.ts';

import { chatMembers } from './chatMember.model.ts';

async function isMember(chatId: string, userId: string): Promise<boolean> {
  const [membership] = await Database.getDatabase()
    .select({ id: chatMembers.id })
    .from(chatMembers)
    .where(and(eq(chatMembers.chatId, chatId), eq(chatMembers.userId, userId)))
    .limit(1);

  return membership !== undefined;
}

async function getMemberIdsByChatIds(
  chatIds: string[],
): Promise<Map<string, string[]>> {
  if (chatIds.length === 0) return new Map();

  const memberships = await Database.getDatabase()
    .select({
      chatId: chatMembers.chatId,
      userId: chatMembers.userId,
    })
    .from(chatMembers)
    .where(inArray(chatMembers.chatId, chatIds));

  const memberIdsByChatId = new Map<string, string[]>();
  for (const membership of memberships) {
    const memberIds = memberIdsByChatId.get(membership.chatId) ?? [];
    memberIds.push(membership.userId);
    memberIdsByChatId.set(membership.chatId, memberIds);
  }

  return memberIdsByChatId;
}

async function getMembersByChatIds(
  chatIds: string[],
): Promise<Map<string, { userId: string; isAdmin: boolean }[]>> {
  if (chatIds.length === 0) return new Map();

  const memberships = await Database.getDatabase()
    .select({
      chatId: chatMembers.chatId,
      userId: chatMembers.userId,
      isAdmin: chatMembers.isAdmin,
    })
    .from(chatMembers)
    .where(inArray(chatMembers.chatId, chatIds))
    .orderBy(asc(chatMembers.joinedAt));

  const membersByChatId = new Map<
    string,
    { userId: string; isAdmin: boolean }[]
  >();

  for (const membership of memberships) {
    const members = membersByChatId.get(membership.chatId) ?? [];
    members.push({
      userId: membership.userId,
      isAdmin: membership.isAdmin,
    });
    membersByChatId.set(membership.chatId, members);
  }

  return membersByChatId;
}

export default {
  isMember,
  getMemberIdsByChatIds,
  getMembersByChatIds,
} as const;
